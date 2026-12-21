// Reine Hilfsfunktionen (auch im Browser nutzbar)

export type ItemEffect =
  | { kind: "heal"; amount: number }
  | { kind: "revive"; percent: number }
  | { kind: "cure"; conditions: string[] | "ALL" }
  | { kind: "tm"; move: string }
  | { kind: "mega"; form: string }
  | { kind: "none" };

export function parseEffect(effect: string | null | undefined): ItemEffect {
  const [kind, arg = ""] = (effect ?? "").split(":");
  switch (kind) {
    case "heal":
      return { kind: "heal", amount: Math.max(1, parseInt(arg, 10) || 0) };
    case "revive":
      return { kind: "revive", percent: Math.max(1, Math.min(100, parseInt(arg, 10) || 50)) };
    case "cure":
      return { kind: "cure", conditions: arg === "ALL" ? "ALL" : arg.split(",").filter(Boolean) };
    case "tm":
      return arg ? { kind: "tm", move: arg } : { kind: "none" };
    case "mega":
      return arg ? { kind: "mega", form: arg } : { kind: "none" };
    default:
      return { kind: "none" };
  }
}

/** Kurzbeschreibung des Effekts für die Anzeige. */
export function effectLabel(effect: string): string {
  const e = parseEffect(effect);
  switch (e.kind) {
    case "heal":
      return e.amount >= 999 ? "heilt alle KP" : `heilt ${e.amount} KP`;
    case "revive":
      return `belebt K.O. (${e.percent} % KP)`;
    case "cure":
      return e.conditions === "ALL" ? "heilt alle Zustände" : `heilt ${e.conditions.join("/")}`;
    case "tm":
      return "bringt Attacke bei";
    case "mega":
      return "Mega-Stein";
    default:
      return "";
  }
}

/** Ist das Item am Pokémon anwendbar (Trank, Status-Heilung, TM)? */
export function isUsable(effect: string) {
  const k = parseEffect(effect).kind;
  return k === "heal" || k === "revive" || k === "cure" || k === "tm";
}

/**
 * Passt der Mega-Stein zu diesem Pokémon? (charizard + "charizard-mega-x" ✔,
 * slowbro-galar + "slowbro-mega" ✘)
 */
export function megaFormFor(heldEffect: string | null | undefined, pokemonName: string): string | null {
  const e = parseEffect(heldEffect);
  if (e.kind !== "mega") return null;
  return e.form.startsWith(`${pokemonName}-`) ? e.form : null;
}

/** Daten der Basisform, die bei der Mega-Entwicklung gesichert werden. */
export type MegaBase = {
  speciesId: number;
  speciesName: string;
  spriteUrl: string;
  types: string[];
  typeMatchups: Record<string, number>;
  baseStats: Record<string, number>;
};
