import { Prisma } from "@prisma/client";
import { db } from "./db";
import { computeDiceStats } from "./rules";
import { computeTypeMatchups, extractBaseStats, fetchPokemonByName, sortedTypes } from "./pokeapi";
import { asStats } from "./types";
import { megaFormFor, type MegaBase } from "./shop";

/**
 * Mega-Entwicklung: Das Pokémon muss den passenden Mega-Stein tragen.
 * Die Basisform wird gesichert; KP-Schaden, Level, Attacken & Modifikatoren bleiben.
 */
export async function megaEvolve(pokemonId: string) {
  const mon = await db.pokemonInstance.findUniqueOrThrow({
    where: { id: pokemonId },
    include: { heldItem: true },
  });
  if (mon.megaBase) throw new Error("Das Pokémon ist schon mega-entwickelt.");

  const form = megaFormFor(mon.heldItem?.effect, mon.speciesName);
  if (!form) throw new Error("Es braucht den passenden Mega-Stein als getragenes Item.");

  const poke = await fetchPokemonByName(form);
  const types = sortedTypes(poke);
  const baseStats = extractBaseStats(poke);
  const { diceStats, scaledHp, hpMax } = computeDiceStats(baseStats, asStats(mon.statMods));
  const damage = Math.max(0, mon.hpMax - mon.hpCurrent);

  const base: MegaBase = {
    speciesId: mon.speciesId,
    speciesName: mon.speciesName,
    spriteUrl: mon.spriteUrl,
    types: (Array.isArray(mon.types) ? mon.types : []) as string[],
    typeMatchups: (mon.typeMatchups ?? {}) as Record<string, number>,
    baseStats: asStats(mon.baseStats),
  };

  await db.pokemonInstance.update({
    where: { id: mon.id },
    data: {
      megaBase: base,
      speciesId: poke.id,
      speciesName: poke.name,
      spriteUrl: poke.sprites?.front_default ?? mon.spriteUrl,
      types,
      typeMatchups: await computeTypeMatchups(types),
      baseStats,
      diceStats,
      scaledHp,
      hpMax,
      hpCurrent: Math.max(mon.hpCurrent === 0 ? 0 : 1, hpMax - damage),
    },
  });
  return mon;
}

/** Verwandelt ein mega-entwickeltes Pokémon zurück in die Basisform. */
export async function revertMega(pokemonId: string) {
  const mon = await db.pokemonInstance.findUniqueOrThrow({ where: { id: pokemonId } });
  const base = mon.megaBase as MegaBase | null;
  if (!base) return null;

  const { diceStats, scaledHp, hpMax } = computeDiceStats(asStats(base.baseStats), asStats(mon.statMods));
  const damage = Math.max(0, mon.hpMax - mon.hpCurrent);

  await db.pokemonInstance.update({
    where: { id: mon.id },
    data: {
      megaBase: Prisma.DbNull,
      speciesId: base.speciesId,
      speciesName: base.speciesName,
      spriteUrl: base.spriteUrl,
      types: base.types,
      typeMatchups: base.typeMatchups,
      baseStats: base.baseStats,
      diceStats,
      scaledHp,
      hpMax,
      hpCurrent: mon.hpCurrent === 0 ? 0 : Math.max(1, hpMax - damage),
    },
  });
  return mon;
}

/** Name für Level-Attacken & Entwicklungen: bei Mega die Basisform. */
export function baseSpeciesName(mon: { speciesName: string; megaBase: unknown }) {
  return (mon.megaBase as MegaBase | null)?.speciesName ?? mon.speciesName;
}
