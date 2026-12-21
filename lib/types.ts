import type { StatKey } from "./rules";

/** Eine gespeicherte Attacke eines Pokémon (JSON-Feld `moves`). */
export type StoredMove = {
  name: string;
  power: number | null;
  powerDice: number | null;
  accuracy: number | null;
  accuracyDc: number | null;
  pp: number | null;
  type: string;
  damageClass: string;
  learnedAt?: number;
  flavorText?: string | null;
};

/** Eintrag in `availableMoves`. */
export type AvailableMove = { name: string; learnedAt: number };

export type StatRecord = Record<StatKey, number>;

export const STAT_KEYS: StatKey[] = [
  "hp",
  "attack",
  "defense",
  "special-attack",
  "special-defense",
  "speed",
];

export const STAT_LABEL: Record<StatKey, string> = {
  hp: "KP",
  attack: "Atk",
  defense: "Def",
  "special-attack": "SpAtk",
  "special-defense": "SpDef",
  speed: "Init",
};

export const CONDITIONS = [
  { value: "NONE", label: "✅ OK" },
  { value: "BRN", label: "🔥 BRN" },
  { value: "PAR", label: "⚡ PAR" },
  { value: "PSN", label: "☠️ PSN" },
  { value: "TOX", label: "🫧 TOX" },
  { value: "SLP", label: "💤 SLP" },
  { value: "FRZ", label: "🧊 FRZ" },
  { value: "FNT", label: "💀 KO" },
] as const;

export type ConditionValue = (typeof CONDITIONS)[number]["value"];

export const TYPE_COLORS: Record<string, string> = {
  bug: "#94bc4a",
  dark: "#736c75",
  dragon: "#6a7baf",
  electric: "#e5c531",
  fairy: "#e397d1",
  fighting: "#cb5f48",
  fire: "#ea7a3c",
  flying: "#7da6de",
  ghost: "#846ab6",
  grass: "#71c558",
  ground: "#cc9f4f",
  ice: "#70cbd4",
  normal: "#aab09f",
  poison: "#b468b7",
  psychic: "#e5709b",
  rock: "#b2a061",
  steel: "#89a1b0",
  water: "#539ae2",
};

export function readableTextColor(hex: string) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 150 ? "#111" : "#fff";
}

/** "rock-smash" -> "Rock Smash" */
export function prettyName(name: string) {
  return (name ?? "")
    .split("-")
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : p))
    .join(" ");
}

export function displayMonName(mon: { nickname?: string | null; speciesName: string }) {
  const species = prettyName(mon.speciesName);
  return mon.nickname ? `${mon.nickname} (${species})` : species;
}

export function asMoves(v: unknown): StoredMove[] {
  return Array.isArray(v) ? (v as StoredMove[]) : [];
}

export function asStats(v: unknown): StatRecord {
  const o = (v ?? {}) as Partial<StatRecord>;
  return {
    hp: o.hp ?? 0,
    attack: o.attack ?? 0,
    defense: o.defense ?? 0,
    "special-attack": o["special-attack"] ?? 0,
    "special-defense": o["special-defense"] ?? 0,
    speed: o.speed ?? 0,
  };
}
