"use server";

import { z } from "zod";
import { PokemonStatus, ConditionStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { id, parseForm, revalidateTrainerPages, slug } from "@/lib/action-utils";
import { computeDiceStats } from "@/lib/rules";
import {
  computeTypeMatchups,
  extractBaseStats,
  fetchMoveByName,
  fetchPokemonByName,
  fetchPokemonForSpecies,
  getEvolutionOptions as fetchEvolutionOptions,
  levelUpMovesAtOrBelowLevel,
  sortedTypes,
  toStoredMove,
  type EvolutionOption,
} from "@/lib/pokeapi";
import { buildPokemonData } from "@/lib/pokemon-factory";
import { repositionInFight } from "@/lib/fight-order";
import { conditionRule } from "@/lib/conditions";
import { baseSpeciesName } from "@/lib/mega";
import { addFightNote, applyBerry, focusSashCheck } from "@/lib/held-triggers";
import { HELD_EFFECTS } from "@/lib/held-effects";
import { asMoves, asStats, displayMonName, prettyName, STAT_KEYS } from "@/lib/types";

const statusEnum = z.enum(["ACTIVE", "BOX", "DEAD"]);
const conditionEnum = z.enum(["NONE", "BRN", "PAR", "PSN", "TOX", "SLP", "FRZ", "FNT"]);

/** Ändert sich durch den Zustand der Init (z. B. Paralyse), wird das Pokémon im Kampf neu eingeordnet. */
async function reorderIfInitChanged(pokemonId: string, oldCondition: string, newCondition: string) {
  if (oldCondition === newCondition) return;
  const m = (c: string) => conditionRule(c)?.initMultiplier ?? 1;
  if (m(oldCondition) !== m(newCondition)) await repositionInFight(pokemonId);
}

async function trainerSlugOf(pokemonId: string) {
  const mon = await db.pokemonInstance.findUnique({
    where: { id: pokemonId },
    select: { trainer: { select: { slug: true } } },
  });
  return mon?.trainer.slug ?? null;
}

export async function addPokemonToTrainer(formData: FormData): Promise<void> {
  const p = parseForm(
    {
      trainerSlug: slug,
      speciesName: z.string().trim().min(1),
      level: z.coerce.number().int().min(1).max(100).default(5),
      status: statusEnum.default("BOX"),
      nickname: z.string().default(""),
    },
    formData
  );

  const trainer = await db.trainer.findUniqueOrThrow({ where: { slug: p.trainerSlug } });

  // Teamgrösse max. 6 – sonst in die Box
  let status = p.status as PokemonStatus;
  if (status === "ACTIVE") {
    const activeCount = await db.pokemonInstance.count({
      where: { trainerId: trainer.id, status: "ACTIVE" },
    });
    if (activeCount >= 6) status = "BOX";
  }

  const data = await buildPokemonData(p.speciesName, p.level, p.nickname);
  await db.pokemonInstance.create({ data: { ...data, trainerId: trainer.id, status } });

  revalidateTrainerPages(p.trainerSlug);
}

export async function movePokemonStatus(formData: FormData): Promise<void> {
  const p = parseForm({ trainerSlug: slug, pokemonId: id, status: statusEnum }, formData);

  if (p.status === "ACTIVE") {
    const current = await db.pokemonInstance.findUniqueOrThrow({ where: { id: p.pokemonId } });
    const activeCount = await db.pokemonInstance.count({
      where: { trainerId: current.trainerId, status: "ACTIVE" },
    });
    if (current.status !== "ACTIVE" && activeCount >= 6) {
      throw new Error("Das Team hat schon 6 Pokémon.");
    }
  }

  await db.pokemonInstance.update({
    where: { id: p.pokemonId },
    data: { status: p.status as PokemonStatus },
  });
  revalidateTrainerPages(p.trainerSlug);
}

export async function updateStatModifier(formData: FormData): Promise<void> {
  const p = parseForm(
    {
      trainerSlug: slug,
      pokemonId: id,
      statKey: z.enum(STAT_KEYS as [string, ...string[]]),
      modValue: z.coerce.number().int().min(-10).max(10),
    },
    formData
  );

  const mon = await db.pokemonInstance.findUniqueOrThrow({ where: { id: p.pokemonId } });
  const statMods = { ...asStats(mon.statMods), [p.statKey]: p.modValue };
  const { diceStats, scaledHp, hpMax } = computeDiceStats(asStats(mon.baseStats), statMods);

  const hpCurrent = mon.hpCurrent === mon.hpMax ? hpMax : Math.min(mon.hpCurrent, hpMax);

  await db.pokemonInstance.update({
    where: { id: mon.id },
    data: { statMods, diceStats, scaledHp, hpMax, hpCurrent },
  });
  revalidateTrainerPages(p.trainerSlug);
}

/** Setzt KP absolut (hpCurrent) oder relativ (delta). */
export async function updateHpCurrent(formData: FormData): Promise<void> {
  const p = parseForm(
    {
      trainerSlug: z.string().optional(),
      pokemonId: id,
      hpCurrent: z.coerce.number().int().optional(),
      delta: z.coerce.number().int().optional(),
    },
    formData
  );

  // Delta atomar in der DB anwenden, damit schnelle −/+-Klicks sich nicht überschreiben
  const mon =
    p.delta != null
      ? await db.pokemonInstance.update({
          where: { id: p.pokemonId },
          data: { hpCurrent: { increment: p.delta } },
          include: { heldItem: true },
        })
      : await db.pokemonInstance.findUniqueOrThrow({ where: { id: p.pokemonId }, include: { heldItem: true } });
  const prevHp = p.delta != null ? mon.hpCurrent - p.delta : mon.hpCurrent;
  const target = p.delta != null ? mon.hpCurrent : (p.hpCurrent ?? mon.hpCurrent);
  let hpCurrent = Math.max(0, Math.min(target, mon.hpMax));
  const notes: string[] = [];

  // Fokusgurt: bei vollen KP überlebt es mit 1 KP
  const sash = focusSashCheck({ hpCurrent: prevHp, hpMax: mon.hpMax, heldItem: mon.heldItem }, hpCurrent);
  if (sash.used) {
    hpCurrent = sash.hp;
    notes.push(`🎗️ ${displayMonName(mon)} hält dank ${mon.heldItem!.name} mit 1 KP durch!`);
  }

  // Bei 0 KP automatisch KO; beim Heilen aus KO wieder OK
  let condition = mon.condition;
  if (hpCurrent === 0) condition = "FNT";
  else if (mon.condition === "FNT") condition = "NONE";

  await db.pokemonInstance.update({
    where: { id: mon.id },
    data: {
      hpCurrent,
      condition,
      ...(condition !== mon.condition ? { conditionTurns: 0 } : {}),
      ...(sash.used ? { heldItemId: null } : {}),
    },
  });

  // Beere, wenn die KP gesunken sind
  if (hpCurrent < prevHp && !sash.used) {
    const note = await applyBerry({ ...mon, hpCurrent });
    if (note) notes.push(note);
  }
  if (notes.length) await addFightNote(mon.id, notes.join("\n"));

  await reorderIfInitChanged(mon.id, mon.condition, condition);
  revalidateTrainerPages(p.trainerSlug || (await trainerSlugOf(mon.id)));
}

export async function updateLevel(formData: FormData): Promise<void> {
  const p = parseForm(
    {
      trainerSlug: slug,
      pokemonId: id,
      level: z.coerce.number().int().min(1).max(100).optional(),
      delta: z.coerce.number().int().optional(),
    },
    formData
  );

  const mon = await db.pokemonInstance.findUniqueOrThrow({ where: { id: p.pokemonId } });
  const level = Math.max(1, Math.min(100, p.delta != null ? mon.level + p.delta : (p.level ?? mon.level)));

  const poke = await fetchPokemonByName(baseSpeciesName(mon));
  const availableMoves = levelUpMovesAtOrBelowLevel(poke, level);

  await db.pokemonInstance.update({ where: { id: mon.id }, data: { level, availableMoves } });
  revalidateTrainerPages(p.trainerSlug);
}

/** Lernt eine Attacke. Bei 4 Attacken muss replaceIndex angegeben werden. */
export async function addMoveManually(formData: FormData): Promise<void> {
  const p = parseForm(
    {
      trainerSlug: slug,
      pokemonId: id,
      moveName: z.string().trim().min(1),
      replaceIndex: z.coerce.number().int().min(-1).max(3).default(-1),
    },
    formData
  );

  const mon = await db.pokemonInstance.findUniqueOrThrow({ where: { id: p.pokemonId } });
  const moves = asMoves(mon.moves);
  const moveName = p.moveName.toLowerCase().replace(/\s+/g, "-");

  if (moves.some((m) => m.name === moveName)) return; // schon bekannt

  const learned = (mon.availableMoves as { name: string; learnedAt: number }[] | null)?.find(
    (m) => m.name === moveName
  );
  const mv = toStoredMove(await fetchMoveByName(moveName), learned?.learnedAt);

  let next = [...moves];
  if (p.replaceIndex >= 0 && p.replaceIndex < moves.length) next[p.replaceIndex] = mv;
  else if (moves.length < 4) next = [...moves, mv];
  else throw new Error("Max. 4 Attacken – wähle eine zum Ersetzen.");

  await db.pokemonInstance.update({ where: { id: mon.id }, data: { moves: next } });
  revalidateTrainerPages(p.trainerSlug);
}

export async function removeMove(formData: FormData): Promise<void> {
  const p = parseForm(
    { trainerSlug: slug, pokemonId: id, moveIndex: z.coerce.number().int().min(0).max(3) },
    formData
  );
  const mon = await db.pokemonInstance.findUniqueOrThrow({ where: { id: p.pokemonId } });
  const next = asMoves(mon.moves).filter((_, i) => i !== p.moveIndex);
  await db.pokemonInstance.update({ where: { id: mon.id }, data: { moves: next } });
  revalidateTrainerPages(p.trainerSlug);
}

export async function deletePokemon(formData: FormData): Promise<void> {
  const p = parseForm({ trainerSlug: slug, pokemonId: id }, formData);
  await db.pokemonInstance.delete({ where: { id: p.pokemonId } });
  revalidateTrainerPages(p.trainerSlug);
}

export async function updatePokemonCondition(formData: FormData): Promise<void> {
  const p = parseForm(
    { trainerSlug: z.string().optional(), pokemonId: id, condition: conditionEnum },
    formData
  );
  const before = await db.pokemonInstance.findUniqueOrThrow({
    where: { id: p.pokemonId },
    include: { heldItem: true },
  });

  // Prunusbeere: heilt einen neuen Zustand sofort und wird verbraucht
  const cures = before.heldItem && HELD_EFFECTS[before.heldItem.slug]?.cureStatus;
  if (cures && p.condition !== "NONE" && p.condition !== "FNT" && p.condition !== before.condition) {
    await db.pokemonInstance.update({ where: { id: p.pokemonId }, data: { heldItemId: null } });
    await addFightNote(
      p.pokemonId,
      `🍒 ${displayMonName(before)} isst ${before.heldItem!.name} und ist sofort wieder geheilt (${p.condition}).`
    );
    revalidateTrainerPages(p.trainerSlug || (await trainerSlugOf(p.pokemonId)));
    return;
  }

  await db.pokemonInstance.update({
    where: { id: p.pokemonId },
    data: { condition: p.condition as ConditionStatus, conditionTurns: 0 },
  });
  await reorderIfInitChanged(p.pokemonId, before.condition, p.condition);
  revalidateTrainerPages(p.trainerSlug || (await trainerSlugOf(p.pokemonId)));
}

export async function updatePokemonNotes(formData: FormData): Promise<void> {
  const p = parseForm(
    { trainerSlug: slug, pokemonId: id, notes: z.string().default("") },
    formData
  );
  await db.pokemonInstance.update({ where: { id: p.pokemonId }, data: { notes: p.notes } });
  revalidateTrainerPages(p.trainerSlug);
}

/** Heilt alle Pokémon eines Trainers voll (Pokémon-Center). Tote bleiben tot. */
export async function healTeam(formData: FormData): Promise<void> {
  const p = parseForm({ trainerSlug: slug }, formData);
  const trainer = await db.trainer.findUniqueOrThrow({
    where: { slug: p.trainerSlug },
    include: { pokemons: { where: { status: { not: "DEAD" } } } },
  });
  await db.$transaction(
    trainer.pokemons.map((m) =>
      db.pokemonInstance.update({
        where: { id: m.id },
        data: { hpCurrent: m.hpMax, condition: "NONE", conditionTurns: 0 },
      })
    )
  );
  revalidateTrainerPages(p.trainerSlug);
}

/* ------------------------------------------------------------------ */
/* Entwicklung                                                         */
/* ------------------------------------------------------------------ */

export type EvolutionResult =
  | { ok: true; options: EvolutionOption[]; level: number }
  | { ok: false; error: string };

/** Wird vom Client aufgerufen, um die Entwicklungen erst bei Bedarf zu laden. */
export async function getEvolutionOptions(pokemonId: string): Promise<EvolutionResult> {
  try {
    const mon = await db.pokemonInstance.findUniqueOrThrow({ where: { id: pokemonId } });
    if (mon.megaBase) return { ok: false, error: "Erst die Mega-Entwicklung zurücknehmen." };
    const options = await fetchEvolutionOptions(mon.speciesName);
    return { ok: true, options, level: mon.level };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Entwickelt ein Pokémon: neue Spezies, Typen, Basiswerte & Sprite.
 * Behalten werden: Level, Spitzname, Attacken, Modifikatoren, Notizen und der erlittene Schaden.
 */
export async function evolvePokemon(formData: FormData): Promise<void> {
  const p = parseForm({ trainerSlug: slug, pokemonId: id, targetSpecies: z.string().min(1) }, formData);

  const mon = await db.pokemonInstance.findUniqueOrThrow({
    where: { id: p.pokemonId },
    include: { heldItem: true },
  });
  if (mon.megaBase) throw new Error("Erst die Mega-Entwicklung zurücknehmen.");

  // Nur echte nächste Entwicklungen zulassen
  const options = await fetchEvolutionOptions(mon.speciesName);
  const option = options.find((o) => o.speciesName === p.targetSpecies);
  if (!option) {
    throw new Error(`${prettyName(mon.speciesName)} kann sich nicht zu ${prettyName(p.targetSpecies)} entwickeln.`);
  }

  const oldPoke = await fetchPokemonByName(mon.speciesName);
  const poke = await fetchPokemonForSpecies(p.targetSpecies, oldPoke.name, oldPoke.species.name);

  const types = sortedTypes(poke);
  const typeMatchups = await computeTypeMatchups(types);
  const baseStats = extractBaseStats(poke);
  const statMods = asStats(mon.statMods);
  const { diceStats, scaledHp, hpMax } = computeDiceStats(baseStats, statMods);
  const damageTaken = Math.max(0, mon.hpMax - mon.hpCurrent);

  await db.pokemonInstance.update({
    where: { id: mon.id },
    data: {
      speciesId: poke.id,
      speciesName: poke.name,
      spriteUrl: poke.sprites?.front_default ?? mon.spriteUrl,
      types,
      typeMatchups,
      baseStats,
      diceStats,
      scaledHp,
      hpMax,
      hpCurrent: Math.max(0, hpMax - damageTaken),
      availableMoves: levelUpMovesAtOrBelowLevel(poke, mon.level),
    },
  });

  // Benötigtes Item verbrauchen: getragen oder aus dem Inventar
  if (option.item) {
    if (mon.heldItem?.slug === option.item) {
      await db.pokemonInstance.update({ where: { id: mon.id }, data: { heldItemId: null } });
    } else {
      const inv = await db.inventoryItem.findFirst({
        where: { trainerId: mon.trainerId, item: { slug: option.item }, quantity: { gt: 0 } },
      });
      if (inv) {
        if (inv.quantity <= 1) await db.inventoryItem.delete({ where: { id: inv.id } });
        else await db.inventoryItem.update({ where: { id: inv.id }, data: { quantity: { decrement: 1 } } });
      }
    }
  }

  await db.fightLog.create({
    data: {
      kind: "info",
      text: `✨ ${mon.nickname || prettyName(mon.speciesName)} hat sich zu ${prettyName(poke.name)} entwickelt!`,
    },
  });

  revalidateTrainerPages(p.trainerSlug);
}
