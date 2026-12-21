import { db } from "./db";
import { effectiveInit } from "./conditions";
import { asStats } from "./types";
import { asStages } from "./battle-env";

/**
 * Ordnet ein Pokémon nach einer Init-Änderung (z. B. Paralyse, Wahlschal) neu in den Kampf ein.
 * Nur dieses Pokémon wird verschoben – die Reihenfolge der anderen (auch manuell sortiert) bleibt.
 * Es landet vor dem ersten Pokémon mit niedrigerem Init, bei Gleichstand dahinter.
 */
export async function repositionInFight(pokemonId: string) {
  const entries = await db.fightEntry.findMany({
    orderBy: { order: "asc" },
    include: { pokemon: { select: { id: true, diceStats: true, condition: true, heldItem: { select: { slug: true } } } } },
  });
  const idx = entries.findIndex((e) => e.pokemonId === pokemonId);
  if (idx < 0) return false;

  const init = (e: (typeof entries)[number]) =>
    effectiveInit(
      asStats(e.pokemon.diceStats).speed,
      e.pokemon.condition,
      e.pokemon.heldItem?.slug,
      asStages(e.stages).speed ?? 0
    );

  const [moved] = entries.splice(idx, 1);
  const myInit = init(moved);
  let insertAt = entries.findIndex((e) => init(e) < myInit);
  if (insertAt < 0) insertAt = entries.length;
  entries.splice(insertAt, 0, moved);

  if (insertAt === idx) return false;

  await db.$transaction(
    entries.map((e, i) => db.fightEntry.update({ where: { id: e.id }, data: { order: i + 1 } }))
  );
  return true;
}
