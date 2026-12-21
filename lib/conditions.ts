import { envPowerMod, stagePowerMod, type BattleEnv, type Stages } from "./battle-env";
import { heldInitMod, heldPowerDiceMod } from "./held-effects";

/**
 * Status-Regeln für den Kampf.
 * Hier lassen sich alle Zahlen & Texte an eure Hausregeln anpassen.
 *
 *  - turnDamage:      Schaden zu Beginn des eigenen Zugs (wird bei „Nächster Zug“ automatisch abgezogen)
 *  - physicalDiceMod: Änderung der Schadenswürfel physischer Attacken (z. B. −1)
 *  - initMultiplier:  Faktor auf den Init-Würfel (z. B. 0.5 = halbiert, gilt auch fürs Sortieren)
 *  - hint:            Kurzer Hinweis, der immer beim Pokémon steht
 *  - turnHint:        Erinnerung, wenn das Pokémon am Zug ist (Würfe macht ihr am Tisch).
 *                     Kann auch eine Funktion des Zugs sein (1 = erster Zug im Zustand).
 */
export type ConditionRule = {
  name: string;
  icon: string;
  /** turn = wievielter Zug in diesem Zustand (1, 2, 3 …) */
  turnDamage?: (hpMax: number, turn: number) => number;
  physicalDiceMod?: number;
  initMultiplier?: number;
  hint: string;
  turnHint?: string | ((turn: number) => string);
};

// Fixer Schaden pro Zug (unsere KP sind klein – Prozentschaden wäre zu viel)
const STATUS_DAMAGE = 2;
// Ab welchem d20-Wurf ein schlafendes Pokémon aufwacht
const WAKE_UP_DC = 11;

export const CONDITION_RULES: Record<string, ConditionRule> = {
  BRN: {
    name: "Verbrennung",
    icon: "🔥",
    turnDamage: () => STATUS_DAMAGE,
    physicalDiceMod: -1,
    hint: `Verbrannt: ${STATUS_DAMAGE} Schaden pro Zug · physische Attacken −1 Schadenswürfel`,
  },
  PSN: {
    name: "Vergiftung",
    icon: "☠️",
    turnDamage: () => STATUS_DAMAGE,
    hint: `Vergiftet: ${STATUS_DAMAGE} Schaden pro Zug`,
  },
  TOX: {
    name: "schwere Vergiftung",
    icon: "🫧",
    // 2, 3, 4, … Schaden
    turnDamage: (_hpMax, turn) => STATUS_DAMAGE + (turn - 1),
    hint: `Schwer vergiftet: ${STATUS_DAMAGE} Schaden, jeden Zug +1 (${STATUS_DAMAGE}, ${STATUS_DAMAGE + 1}, ${STATUS_DAMAGE + 2} …)`,
  },
  PAR: {
    name: "Paralyse",
    icon: "⚡",
    initMultiplier: 0.5,
    hint: "Paralysiert: Init halbiert",
    turnHint: "Paralyse-Wurf: d20 1–5 → kann diesen Zug nicht handeln (25 %)",
  },
  SLP: {
    name: "Schlaf",
    icon: "💤",
    hint: `Schläft: kann nicht angreifen · ab dem 2. Zug Aufwach-Wurf d20 ≥ ${WAKE_UP_DC}`,
    turnHint: (turn) =>
      turn === 1
        ? "Schläft – kann diesen Zug nicht handeln. Ab dem nächsten Zug darf für das Aufwachen gewürfelt werden."
        : `Aufwach-Wurf: Spieler würfelt d20 – ab ${WAKE_UP_DC} wacht es auf und kann handeln, sonst schläft es weiter`,
  },
  FRZ: {
    name: "Einfrieren",
    icon: "🧊",
    hint: "Eingefroren: kann nicht angreifen",
    turnHint: "Eingefroren – Auftau-Wurf: d20 17–20 → taut auf und kann handeln (20 %)",
  },
};

/** Erinnerungstext für den Zug (turn = wievielter Zug im Zustand, ab 1). */
export function turnHintFor(rule: ConditionRule, turn: number): string | null {
  if (!rule.turnHint) return null;
  return typeof rule.turnHint === "function" ? rule.turnHint(turn) : rule.turnHint;
}

export function conditionRule(condition: string | null | undefined): ConditionRule | null {
  return condition ? (CONDITION_RULES[condition] ?? null) : null;
}

/** Effektive Schadenswürfel einer Attacke: Status (z. B. Verbrennung) + getragenes Item (mind. 1). */
export function effectivePowerDice(
  move: { powerDice: number | null; damageClass: string; type?: string },
  condition: string | null | undefined,
  heldSlug?: string | null,
  battle?: { env?: BattleEnv; stages?: Stages }
): number | null {
  if (!move.powerDice) return move.powerDice;
  const mod = move.damageClass === "physical" ? (conditionRule(condition)?.physicalDiceMod ?? 0) : 0;
  return Math.max(
    1,
    move.powerDice +
      mod +
      heldPowerDiceMod(heldSlug, move.damageClass) +
      envPowerMod(move.type, battle?.env) +
      stagePowerMod(battle?.stages, move.damageClass)
  );
}

/** Effektiver Init-Würfel: Status (z. B. Paralyse halbiert) + getragenes Item + Init-Stufe (mind. 1). */
export function effectiveInit(
  initDice: number,
  condition: string | null | undefined,
  heldSlug?: string | null,
  speedStage = 0
): number {
  const m = conditionRule(condition)?.initMultiplier ?? 1;
  const base = m === 1 ? initDice : Math.max(1, Math.floor(initDice * m));
  return Math.max(1, base + heldInitMod(heldSlug) + speedStage);
}
