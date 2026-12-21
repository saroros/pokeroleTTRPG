/**
 * Wetter, Feld & Statuswert-Stufen im Kampf – TTRPG-Version mit festen Werten.
 * Hier lassen sich alle Zahlen anpassen.
 */

export type WeatherId = "NONE" | "SUN" | "RAIN" | "SAND" | "HAIL";
export type TerrainId = "NONE" | "ELECTRIC" | "GRASSY" | "MISTY" | "PSYCHIC";

type EnvRule = {
  label: string;
  icon: string;
  /** Kurzbeschreibung für alle am Tisch */
  summary: string;
  /** ±Schadenswürfel nach Attacken-Typ */
  powerByType?: Record<string, number>;
  /** KP-Änderung zu Beginn des Zugs (Typen des Pokémon) */
  turnHp?: (types: string[]) => number;
  /** Zusätzliche d4 für die Verteidigung */
  defense?: (types: string[]) => { def: number; spDef: number };
};

/** Fester Schaden durch Sandsturm/Hagel pro Zug (wie Status-Schaden) */
export const WEATHER_DAMAGE = 2;
/** Heilung durch Grasfeld pro Zug */
export const GRASSY_HEAL = 1;

export const WEATHERS: Record<WeatherId, EnvRule> = {
  NONE: { label: "Kein Wetter", icon: "🌤️", summary: "" },
  SUN: {
    label: "Sonne",
    icon: "☀️",
    summary: "Feuer-Attacken +1 Würfel, Wasser-Attacken −1 Würfel",
    powerByType: { fire: 1, water: -1 },
  },
  RAIN: {
    label: "Regen",
    icon: "🌧️",
    summary: "Wasser-Attacken +1 Würfel, Feuer-Attacken −1 Würfel",
    powerByType: { water: 1, fire: -1 },
  },
  SAND: {
    label: "Sandsturm",
    icon: "🏜️",
    summary: `${WEATHER_DAMAGE} Schaden pro Zug (ausser Gestein/Boden/Stahl) · Gestein +1 d4 SpDef`,
    turnHp: (t) => (t.some((x) => ["rock", "ground", "steel"].includes(x)) ? 0 : -WEATHER_DAMAGE),
    defense: (t) => ({ def: 0, spDef: t.includes("rock") ? 1 : 0 }),
  },
  HAIL: {
    label: "Hagel",
    icon: "🌨️",
    summary: `${WEATHER_DAMAGE} Schaden pro Zug (ausser Eis) · Eis +1 d4 Def`,
    turnHp: (t) => (t.includes("ice") ? 0 : -WEATHER_DAMAGE),
    defense: (t) => ({ def: t.includes("ice") ? 1 : 0, spDef: 0 }),
  },
};

export const TERRAINS: Record<TerrainId, EnvRule> = {
  NONE: { label: "Kein Feld", icon: "⬜", summary: "" },
  ELECTRIC: {
    label: "Elektrofeld",
    icon: "⚡",
    summary: "Elektro-Attacken +1 Würfel · Pokémon am Boden schlafen nicht ein",
    powerByType: { electric: 1 },
  },
  GRASSY: {
    label: "Grasfeld",
    icon: "🌿",
    summary: `Pflanzen-Attacken +1 Würfel · +${GRASSY_HEAL} KP pro Zug (ausser Flug-Pokémon)`,
    powerByType: { grass: 1 },
    turnHp: (t) => (t.includes("flying") ? 0 : GRASSY_HEAL),
  },
  MISTY: {
    label: "Nebelfeld",
    icon: "🌫️",
    summary: "Drachen-Attacken −1 Würfel · Pokémon am Boden bekommen keine Statusprobleme",
    powerByType: { dragon: -1 },
  },
  PSYCHIC: {
    label: "Psychofeld",
    icon: "🔮",
    summary: "Psycho-Attacken +1 Würfel · keine Erstschlag-Attacken gegen Pokémon am Boden",
    powerByType: { psychic: 1 },
  },
};

export function weatherRule(id: string | null | undefined) {
  return WEATHERS[(id ?? "NONE") as WeatherId] ?? WEATHERS.NONE;
}
export function terrainRule(id: string | null | undefined) {
  return TERRAINS[(id ?? "NONE") as TerrainId] ?? TERRAINS.NONE;
}

export type BattleEnv = { weather?: string | null; terrain?: string | null };

/** ±Würfel durch Wetter & Feld für einen Attacken-Typ */
export function envPowerMod(moveType: string | undefined, env?: BattleEnv) {
  if (!moveType || !env) return 0;
  return (weatherRule(env.weather).powerByType?.[moveType] ?? 0) + (terrainRule(env.terrain).powerByType?.[moveType] ?? 0);
}

/** Zusätzliche Verteidigungswürfel durch Wetter */
export function envDefenseMods(types: string[], env?: BattleEnv) {
  return weatherRule(env?.weather).defense?.(types) ?? { def: 0, spDef: 0 };
}

/** KP-Änderungen zu Beginn des Zugs durch Wetter & Feld, mit Beschriftung */
export function envTurnHp(types: string[], env?: BattleEnv): { change: number; label: string }[] {
  const out: { change: number; label: string }[] = [];
  for (const rule of [weatherRule(env?.weather), terrainRule(env?.terrain)]) {
    const change = rule.turnHp?.(types) ?? 0;
    if (change) out.push({ change, label: `${rule.icon} ${rule.label}` });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Statuswert-Stufen (z. B. nach Schwerttanz): ±1 Würfel pro Stufe

export const STAGE_KEYS = ["attack", "defense", "special-attack", "special-defense", "speed"] as const;
export type StageKey = (typeof STAGE_KEYS)[number];
export type Stages = Partial<Record<StageKey, number>>;
export const STAGE_LABEL: Record<StageKey, string> = {
  attack: "Atk",
  defense: "Def",
  "special-attack": "SpAtk",
  "special-defense": "SpDef",
  speed: "Init",
};
export const MAX_STAGE = 3;

export function asStages(v: unknown): Stages {
  if (!v || typeof v !== "object") return {};
  const out: Stages = {};
  for (const k of STAGE_KEYS) {
    const n = Number((v as Record<string, unknown>)[k]);
    if (Number.isFinite(n) && n !== 0) out[k] = Math.max(-MAX_STAGE, Math.min(MAX_STAGE, Math.trunc(n)));
  }
  return out;
}

/** ±Würfel für eine Attacke durch Atk-/SpAtk-Stufe */
export function stagePowerMod(stages: Stages | undefined, damageClass: string) {
  if (!stages) return 0;
  if (damageClass === "physical") return stages.attack ?? 0;
  if (damageClass === "special") return stages["special-attack"] ?? 0;
  return 0;
}

export function formatStage(n: number) {
  return n > 0 ? `+${n}` : `−${Math.abs(n)}`;
}
