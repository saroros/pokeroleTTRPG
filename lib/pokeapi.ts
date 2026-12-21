import { StatKey, diceTier, accuracyToDC } from "./rules";
import { SHOP_CATALOG } from "./shop-catalog";

const POKEAPI = "https://pokeapi.co/api/v2";

export type PokePokemon = {
  id: number;
  name: string;
  species: { name: string; url: string };
  sprites?: { front_default?: string | null };
  stats: { base_stat: number; stat: { name: StatKey } }[];
  types: { slot: number; type: { name: string } }[];
  moves: {
    move: { name: string; url: string };
    version_group_details: {
      level_learned_at: number;
      move_learn_method: { name: string };
    }[];
  }[];
};

export type PokeMove = {
  name: string;
  accuracy: number | null;
  power: number | null;
  pp: number | null;
  type: { name: string };
  damage_class: { name: string };
  flavor_text_entries?: {
    flavor_text: string;
    language: { name: string };
    version_group: { name: string };
  }[];
  effect_entries?: {
    effect: string;
    short_effect: string;
    language: { name: string };
  }[];
};

export type MoveSummary = {
  name: string;
  power: number | null;
  accuracy: number | null;
 accuracyDc: number | null;
   pp: number | null;
  type: string;
  damageClass: string;
  learnedAt?: number;
    powerDice: number | null;
    flavorText?: string | null;

};

export async function fetchPokemonByName(nameOrId: string): Promise<PokePokemon> {
  const q = String(nameOrId).trim().toLowerCase();

  // if user typed "25" etc, that's fine — PokéAPI accepts numeric IDs too
  const res = await fetch(`${POKEAPI}/pokemon/${encodeURIComponent(q)}`, {
    next: { revalidate: 60 * 60 },
  });

  if (!res.ok) throw new Error(`PokéAPI pokemon fetch failed: ${res.status}`);
  return res.json();
}


export async function fetchMoveByName(name: string): Promise<PokeMove> {
  const res = await fetch(`${POKEAPI}/move/${encodeURIComponent(name.toLowerCase())}`, {
    next: { revalidate: 60 * 60 },
  });
  if (!res.ok) throw new Error(`PokéAPI move fetch failed: ${res.status}`);
  return res.json();
}

export function extractBaseStats(p: PokePokemon): Record<StatKey, number> {
  const out: Record<StatKey, number> = {
    hp: 0,
    attack: 0,
    defense: 0,
    "special-attack": 0,
    "special-defense": 0,
    speed: 0,
  };
  for (const s of p.stats) {
    if (s.stat.name in out) out[s.stat.name] = s.base_stat;
  }
  return out;
}

export function levelUpMovesAtOrBelowLevel(p: PokePokemon, level: number) {
  const candidates: { name: string; learnedAt: number }[] = [];

  for (const m of p.moves) {
    const best = m.version_group_details
      .filter((d) => d.move_learn_method.name === "level-up")
      .map((d) => d.level_learned_at)
      .filter((n) => n > 0 && n <= level)
      .sort((a, b) => b - a)[0];

    if (best !== undefined) candidates.push({ name: m.move.name, learnedAt: best });
  }

  candidates.sort((a, b) => b.learnedAt - a.learnedAt);

  const seen = new Set<string>();
  return candidates.filter((c) => (seen.has(c.name) ? false : (seen.add(c.name), true)));
}

export async function autoPick4Moves(p: PokePokemon, level: number): Promise<MoveSummary[]> {
  const eligible = levelUpMovesAtOrBelowLevel(p, level).slice(0, 4);

  const details = await Promise.all(
    eligible.map(async (m) => {
      const mv = await fetchMoveByName(m.name);
      return {
        name: mv.name,
        power: mv.power,
        accuracy: mv.accuracy,
        pp: mv.pp,
        type: mv.type.name,
        damageClass: mv.damage_class.name,
        learnedAt: m.learnedAt,
        powerDice: mv.power == null ? null : diceTier(mv.power),
        accuracyDc: accuracyToDC(mv.accuracy),
        flavorText: pickMoveHoverText(mv)
      } satisfies MoveSummary;
    })
  );

  return details;
}

const ALL_TYPES = [
  "normal","fire","water","electric","grass","ice","fighting","poison","ground",
  "flying","psychic","bug","rock","ghost","dragon","dark","steel","fairy",
] as const;

type PokeType = {
  name: string;
  damage_relations: {
    double_damage_from: { name: string }[];
    half_damage_from: { name: string }[];
    no_damage_from: { name: string }[];
  };
};

export async function fetchTypeByName(name: string): Promise<PokeType> {
  const res = await fetch(`${POKEAPI}/type/${encodeURIComponent(name.toLowerCase())}`, {
    next: { revalidate: 60 * 60 * 24 },
  });
  if (!res.ok) throw new Error(`PokéAPI type fetch failed: ${res.status}`);
  return res.json();
}

/**
 * Returns a map of attackingType -> multiplier (0, 0.25, 0.5, 1, 2, 4)
 * for a Pokémon with the given defender types.
 */
export async function computeTypeMatchups(defenderTypes: string[]) {
  const mult: Record<string, number> = {};
  for (const t of ALL_TYPES) mult[t] = 1;

  // Combine relations by multiplying across the defender's types
  const typeData = await Promise.all(defenderTypes.map(fetchTypeByName));

  for (const td of typeData) {
    for (const a of td.damage_relations.double_damage_from) mult[a.name] = (mult[a.name] ?? 1) * 2;
    for (const a of td.damage_relations.half_damage_from) mult[a.name] = (mult[a.name] ?? 1) * 0.5;
    for (const a of td.damage_relations.no_damage_from) mult[a.name] = 0;
  }

  // If something became 0 due to immunity, keep it 0 even if other type would multiply it
  // (the loop above already sets to 0; but multiplication might have happened earlier)
  for (const k of Object.keys(mult)) {
    if (mult[k] === 0) continue;
    // normalize floating rounding artifacts like 0.2500000000004
    const v = mult[k];
    mult[k] = Math.round(v * 100) / 100;
  }

  return mult;
}

export function pickMoveHoverText(mv: PokeMove): string | null {
  // Prefer short_effect (cleaner text), fallback to flavor text.
  const short = mv.effect_entries?.find((e) => e.language.name === "en")?.short_effect;
  if (short) return short.replace(/\$effect_chance/g, "").trim();

  const flavor = mv.flavor_text_entries?.find((e) => e.language.name === "en")?.flavor_text;
  if (!flavor) return null;

  return flavor.replace(/\f/g, " ").trim();
}


/** Wandelt eine PokéAPI-Attacke in das gespeicherte Format um. */
export function toStoredMove(mv: PokeMove, learnedAt?: number): MoveSummary {
  return {
    name: mv.name,
    power: mv.power,
    powerDice: mv.power == null ? null : diceTier(mv.power),
    accuracy: mv.accuracy,
    accuracyDc: accuracyToDC(mv.accuracy),
    pp: mv.pp,
    type: mv.type.name,
    damageClass: mv.damage_class.name,
    ...(learnedAt != null ? { learnedAt } : {}),
    flavorText: pickMoveHoverText(mv),
  };
}

export function sortedTypes(p: PokePokemon): string[] {
  return [...(p.types ?? [])].sort((a, b) => a.slot - b.slot).map((t) => t.type.name);
}

/* ------------------------------------------------------------------ */
/* Entwicklungen                                                       */
/* ------------------------------------------------------------------ */

type PokeSpecies = {
  name: string;
  evolution_chain: { url: string } | null;
  varieties: { is_default: boolean; pokemon: { name: string } }[];
};

type EvolutionDetail = {
  trigger: { name: string } | null;
  min_level: number | null;
  item: { name: string } | null;
  held_item: { name: string } | null;
  min_happiness: number | null;
  min_affection: number | null;
  known_move: { name: string } | null;
  known_move_type: { name: string } | null;
  location: { name: string } | null;
  time_of_day: string;
  gender: number | null;
};

type ChainLink = {
  species: { name: string };
  evolution_details: EvolutionDetail[];
  evolves_to: ChainLink[];
};

export type EvolutionOption = {
  speciesName: string;
  minLevel: number | null;
  /** Lesbare Bedingung, z. B. "ab Lv 16" oder "mit Feuerstein". */
  condition: string;
  /** Benötigtes Item (Slug), z. B. "fire-stone" oder getragenes "metal-coat" */
  item: string | null;
};

async function fetchJson<T>(url: string, revalidate = 60 * 60 * 24): Promise<T> {
  const res = await fetch(url, { next: { revalidate } });
  if (!res.ok) throw new Error(`PokéAPI fetch failed (${res.status}): ${url}`);
  return res.json();
}

const pretty = (n: string) =>
  n.split("-").map((p) => (p ? p[0].toUpperCase() + p.slice(1) : p)).join(" ");

// Deutsche Item-Namen aus dem Shop-Katalog (z. B. fire-stone -> Feuerstein)
const ITEM_NAMES = new Map(SHOP_CATALOG.map((i) => [i.slug, i.name]));
const itemName = (slug: string) => ITEM_NAMES.get(slug) ?? pretty(slug);

function describeEvolution(d: EvolutionDetail | undefined): string {
  if (!d) return "Spezielle Bedingung";
  const parts: string[] = [];
  const trigger = d.trigger?.name;

  if (d.min_level) parts.push(`ab Lv ${d.min_level}`);
  if (trigger === "use-item" && d.item) parts.push(`mit ${itemName(d.item.name)}`);
  if (trigger === "trade") parts.push("durch Tausch");
  if (d.held_item) parts.push(`trägt ${itemName(d.held_item.name)}`);
  if (d.min_happiness) parts.push("hohe Freundschaft");
  if (d.min_affection) parts.push("hohe Zuneigung");
  if (d.known_move) parts.push(`kennt ${pretty(d.known_move.name)}`);
  if (d.known_move_type) parts.push(`kennt ${pretty(d.known_move_type.name)}-Attacke`);
  if (d.location) parts.push(`an Ort: ${pretty(d.location.name)}`);
  if (d.time_of_day === "day") parts.push("tagsüber");
  if (d.time_of_day === "night") parts.push("nachts");
  if (d.gender === 1) parts.push("nur weiblich");
  if (d.gender === 2) parts.push("nur männlich");

  if (parts.length === 0) {
    if (trigger === "level-up") return "Level-up (Spezialbedingung)";
    return trigger ? pretty(trigger) : "Spezielle Bedingung";
  }
  return parts.join(", ");
}

function findLink(link: ChainLink, speciesName: string): ChainLink | null {
  if (link.species.name === speciesName) return link;
  for (const next of link.evolves_to) {
    const found = findLink(next, speciesName);
    if (found) return found;
  }
  return null;
}

/** Mögliche nächste Entwicklungen für ein Pokémon (nach PokéAPI-Name, z. B. "charmander"). */
export async function getEvolutionOptions(pokemonName: string): Promise<EvolutionOption[]> {
  const poke = await fetchPokemonByName(pokemonName);
  const species = await fetchJson<PokeSpecies>(poke.species.url);
  if (!species.evolution_chain) return [];

  const chain = await fetchJson<{ chain: ChainLink }>(species.evolution_chain.url);
  const link = findLink(chain.chain, species.name);
  if (!link) return [];

  return link.evolves_to.map((next) => {
    // Bei mehreren Wegen den einfachsten (Level-up mit Level) bevorzugen
    const details = next.evolution_details ?? [];
    const best = details.find((d) => d.min_level) ?? details[0];
    return {
      speciesName: next.species.name,
      minLevel: best?.min_level ?? null,
      condition: describeEvolution(best),
      item: best?.item?.name ?? best?.held_item?.name ?? null,
    };
  });
}

/**
 * Lädt das passende Pokémon zu einer Spezies. Regionalformen werden beibehalten,
 * falls vorhanden (z. B. vulpix-alola -> ninetales-alola).
 */
export async function fetchPokemonForSpecies(
  speciesName: string,
  previousPokemonName?: string,
  previousSpeciesName?: string
): Promise<PokePokemon> {
  const species = await fetchJson<PokeSpecies>(
    `${POKEAPI}/pokemon-species/${encodeURIComponent(speciesName)}`
  );

  let chosen = species.varieties.find((v) => v.is_default)?.pokemon.name ?? speciesName;

  if (previousPokemonName && previousSpeciesName && previousPokemonName.startsWith(`${previousSpeciesName}-`)) {
    const suffix = previousPokemonName.slice(previousSpeciesName.length); // z. B. "-alola"
    const regional = species.varieties.find((v) => v.pokemon.name.endsWith(suffix));
    if (regional) chosen = regional.pokemon.name;
  }

  return fetchPokemonByName(chosen);
}

/** Attacken, die ein Pokémon per TM (Lernmethode „machine“, irgendeine Edition) lernen kann. */
export async function machineMoves(pokemonName: string): Promise<Set<string>> {
  const poke = await fetchPokemonByName(pokemonName);
  const set = new Set<string>();
  for (const m of poke.moves) {
    if (m.version_group_details.some((d) => d.move_learn_method.name === "machine")) set.add(m.move.name);
  }
  return set;
}
