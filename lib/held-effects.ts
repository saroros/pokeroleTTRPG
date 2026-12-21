/**
 * Effekte getragener Items – übertragen auf unser TTRPG
 * (KP ~15–60, Schaden in d6-Würfeln, Verteidigung in d4, Statusschaden fix 2).
 * Zahlen & Texte hier anpassen.
 *
 *  - summary:        Kurzbeschreibung beim Pokémon
 *  - turnHp:         KP-Änderung zu Beginn des eigenen Zugs (+ heilt, − Schaden) – wird bei „Nächster Zug“ angewendet
 *  - powerDice:      zusätzliche Schadenswürfel (physical / special / all) – wird in der Attackenliste angezeigt
 *  - initMod:        Init-Änderung (zählt auch fürs Sortieren)
 *  - defDice/spDefDice: zusätzliche d4 beim Verteidigungswurf
 *  - onlyIfCanEvolve: Effekt gilt nur, wenn sich das Pokémon noch entwickeln kann (Evolith)
 *  - focusSash:      überlebt einen Treffer bei vollen KP mit 1 KP (einmalig, wird automatisch angewendet)
 *  - berry:          heilt automatisch, sobald die KP auf die Hälfte oder weniger fallen (einmalig)
 *  - cureStatus:     heilt einen neuen Zustand sofort (einmalig, automatisch)
 *  - reminder:       Erinnerung im Kampf, wenn das Pokémon am Zug ist
 */
export type HeldEffect = {
  summary: string;
  turnHp?: (types: string[]) => number;
  powerDice?: { physical?: number; special?: number; all?: number };
  initMod?: number;
  defDice?: number;
  spDefDice?: number;
  onlyIfCanEvolve?: boolean;
  focusSash?: boolean;
  berry?: { heal: number };
  cureStatus?: boolean;
  reminder?: string;
};

export const HELD_EFFECTS: Record<string, HeldEffect> = {
  leftovers: {
    summary: "+2 KP zu Beginn jedes eigenen Zugs",
    turnHp: () => 2,
  },
  "black-sludge": {
    summary: "Gift-Typ: +2 KP pro Zug · alle anderen: −2 KP pro Zug",
    turnHp: (types) => (types.includes("poison") ? 2 : -2),
  },
  "life-orb": {
    summary: "+1 Schadenswürfel auf alle Schadens-Attacken · nach jedem Angriff 2 KP Rückstoss",
    powerDice: { all: 1 },
    reminder: "Leben-Orb: nach dem Angriff 2 KP Rückstoss abziehen",
  },
  "choice-band": {
    summary: "+1 Schadenswürfel auf physische Attacken · bleibt bei der ersten gewählten Attacke",
    powerDice: { physical: 1 },
    reminder: "Wahlband: nur die zuerst gewählte Attacke einsetzen",
  },
  "choice-specs": {
    summary: "+1 Schadenswürfel auf Spezial-Attacken · bleibt bei der ersten gewählten Attacke",
    powerDice: { special: 1 },
    reminder: "Wahlglas: nur die zuerst gewählte Attacke einsetzen",
  },
  "choice-scarf": {
    summary: "Init +2 · bleibt bei der ersten gewählten Attacke",
    initMod: 2,
    reminder: "Wahlschal: nur die zuerst gewählte Attacke einsetzen",
  },
  "focus-sash": {
    summary: "Bei vollen KP: überlebt einen K.O.-Treffer mit 1 KP (einmalig, wird verbraucht)",
    focusSash: true,
  },
  "assault-vest": {
    summary: "+1 d4 beim SpDef-Verteidigungswurf · nur Schadens-Attacken einsetzbar",
    spDefDice: 1,
    reminder: "Offensivweste: keine Status-Attacken",
  },
  "rocky-helmet": {
    summary: "Angreifer mit Kontakt-Attacke erleidet 2 Schaden",
    reminder: "Beulenhelm: wer mit Kontakt angreift, erleidet 2 Schaden",
  },
  eviolite: {
    summary: "+1 d4 bei Def- und SpDef-Verteidigung, solange es sich noch entwickeln kann",
    defDice: 1,
    spDefDice: 1,
    onlyIfCanEvolve: true,
  },
  "expert-belt": {
    summary: "+1 Schadenswürfel bei sehr effektiven Attacken",
    reminder: "Expertengurt: +1 Würfel, wenn die Attacke sehr effektiv ist",
  },
  "sitrus-berry": {
    summary: "Fallen die KP auf die Hälfte oder weniger: heilt 5 KP (einmalig)",
    berry: { heal: 5 },
  },
  "oran-berry": {
    summary: "Fallen die KP auf die Hälfte oder weniger: heilt 3 KP (einmalig)",
    berry: { heal: 3 },
  },
  "lum-berry": {
    summary: "Heilt sofort einen neuen Zustand (einmalig)",
    cureStatus: true,
  },
};

type HeldItemLike = { slug: string; effect?: string | null; description?: string | null } | null | undefined;

export function heldEffect(item: HeldItemLike): HeldEffect | null {
  if (!item) return null;
  const known = HELD_EFFECTS[item.slug];
  if (known) return known;
  if (item.effect?.startsWith("mega:")) return { summary: "Mega-Stein: ermöglicht die Mega-Entwicklung" };
  return null;
}

/** Text für die Anzeige beim Pokémon (bekannter Effekt, sonst Item-Beschreibung). */
export function heldEffectText(item: HeldItemLike): string {
  return heldEffect(item)?.summary ?? "";
}

/** Zusätzliche Schadenswürfel durch das getragene Item. */
export function heldPowerDiceMod(slug: string | null | undefined, damageClass: string): number {
  const e = slug ? HELD_EFFECTS[slug] : undefined;
  if (!e?.powerDice || damageClass === "status") return 0;
  return (e.powerDice.all ?? 0) + (damageClass === "physical" ? (e.powerDice.physical ?? 0) : 0) +
    (damageClass === "special" ? (e.powerDice.special ?? 0) : 0);
}

export function heldInitMod(slug: string | null | undefined): number {
  return (slug ? HELD_EFFECTS[slug]?.initMod : 0) ?? 0;
}

/** Zusätzliche d4 für den Verteidigungswurf. */
export function heldDefenseMods(slug: string | null | undefined, canEvolve: boolean) {
  const e = slug ? HELD_EFFECTS[slug] : undefined;
  if (!e || (e.onlyIfCanEvolve && !canEvolve)) return { def: 0, spDef: 0 };
  return { def: e.defDice ?? 0, spDef: e.spDefDice ?? 0 };
}
