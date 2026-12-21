import { db } from "./db";
import { HELD_EFFECTS } from "./held-effects";
import { displayMonName } from "./types";

/** Hängt einen Hinweis an die Zug-Anzeige im Kampf (nur wenn das Pokémon im Kampf ist). */
export async function addFightNote(pokemonId: string, text: string) {
  if (!text) return;
  const inFight = await db.fightEntry.findUnique({ where: { pokemonId }, select: { id: true } });
  if (!inFight) return;
  const config = await db.fightConfig.findUnique({ where: { id: "global" } });
  if (!config) return;
  const turnNote = config.turnNote ? `${config.turnNote}\n${text}` : text;
  await db.fightConfig.update({ where: { id: "global" }, data: { turnNote } });
}

type MonForTrigger = {
  id: string;
  nickname: string;
  speciesName: string;
  hpCurrent: number;
  hpMax: number;
  heldItem: { slug: string; name: string } | null;
};

/**
 * Beeren: Fallen die KP auf die Hälfte oder weniger (aber nicht K.O.), heilt die Beere und wird verbraucht.
 * Gibt den Hinweistext zurück (oder "").
 */
export async function applyBerry(mon: MonForTrigger): Promise<string> {
  const berry = mon.heldItem ? HELD_EFFECTS[mon.heldItem.slug]?.berry : undefined;
  if (!berry || mon.hpCurrent <= 0 || mon.hpCurrent > Math.floor(mon.hpMax / 2)) return "";
  const hp = Math.min(mon.hpMax, mon.hpCurrent + berry.heal);
  await db.pokemonInstance.update({ where: { id: mon.id }, data: { hpCurrent: hp, heldItemId: null } });
  return `🍒 ${displayMonName(mon)} isst ${mon.heldItem!.name}: +${hp - mon.hpCurrent} KP (${mon.hpCurrent} → ${hp})`;
}

/**
 * Fokusgurt: Bei vollen KP überlebt das Pokémon einen K.O.-Treffer mit 1 KP. Liefert die neuen KP
 * und ob der Gurt verbraucht wurde.
 */
export function focusSashCheck(mon: { hpCurrent: number; hpMax: number; heldItem: { slug: string } | null }, newHp: number) {
  const sash = mon.heldItem && HELD_EFFECTS[mon.heldItem.slug]?.focusSash;
  if (sash && mon.hpCurrent >= mon.hpMax && newHp <= 0) return { hp: 1, used: true };
  return { hp: newHp, used: false };
}

/** Für Evolith: Kann sich das Pokémon noch entwickeln? (nur abgefragt, wenn es Evolith trägt) */
export async function canStillEvolve(mon: { speciesName: string; megaBase: unknown; heldItem: { slug: string } | null }) {
  if (!mon.heldItem || !HELD_EFFECTS[mon.heldItem.slug]?.onlyIfCanEvolve) return false;
  if (mon.megaBase) return false;
  try {
    const { getEvolutionOptions } = await import("./pokeapi");
    return (await getEvolutionOptions(mon.speciesName)).length > 0;
  } catch {
    return false;
  }
}
