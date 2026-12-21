import { computeDiceStats } from "./rules";
import {
  autoPick4Moves,
  computeTypeMatchups,
  extractBaseStats,
  fetchPokemonByName,
  levelUpMovesAtOrBelowLevel,
  sortedTypes,
} from "./pokeapi";
import type { StatRecord } from "./types";

export const EMPTY_MODS: StatRecord = {
  hp: 0,
  attack: 0,
  defense: 0,
  "special-attack": 0,
  "special-defense": 0,
  speed: 0,
};

/** Baut die Daten für ein neues PokemonInstance aus PokéAPI (ohne trainerId/status). */
export async function buildPokemonData(speciesNameOrId: string, level: number, nickname = "") {
  const poke = await fetchPokemonByName(speciesNameOrId);
  const types = sortedTypes(poke);
  const typeMatchups = await computeTypeMatchups(types);
  const baseStats = extractBaseStats(poke);
  const { diceStats, scaledHp, hpMax } = computeDiceStats(baseStats, EMPTY_MODS);
  const moves = await autoPick4Moves(poke, level);
  const availableMoves = levelUpMovesAtOrBelowLevel(poke, level);

  return {
    speciesId: poke.id,
    speciesName: poke.name,
    nickname,
    level,
    spriteUrl: poke.sprites?.front_default ?? "",
    baseStats,
    statMods: EMPTY_MODS,
    diceStats,
    scaledHp,
    hpMax,
    hpCurrent: hpMax,
    moves,
    availableMoves,
    types,
    typeMatchups,
  };
}
