"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { id, parseForm, revalidateTrainerPages, slug } from "@/lib/action-utils";
import { buildPokemonData } from "@/lib/pokemon-factory";
import { asStats, displayMonName } from "@/lib/types";
import { conditionRule, effectiveInit, turnHintFor } from "@/lib/conditions";
import { revertMega } from "@/lib/mega";
import { HELD_EFFECTS } from "@/lib/held-effects";
import { asStages, envTurnHp, MAX_STAGE, STAGE_KEYS, TERRAINS, WEATHERS, type BattleEnv } from "@/lib/battle-env";
import { repositionInFight } from "@/lib/fight-order";
import { applyBerry } from "@/lib/held-triggers";

const CONFIG_ID = "global";
const NPC_SLUG = "wilde-pokemon";

async function getConfig() {
  return db.fightConfig.upsert({
    where: { id: CONFIG_ID },
    create: { id: CONFIG_ID },
    update: {},
  });
}

async function getNpcTrainer() {
  return db.trainer.upsert({
    where: { slug: NPC_SLUG },
    create: { name: "Wilde Pokémon", slug: NPC_SLUG, editKey: "", isNpc: true },
    update: { isNpc: true },
  });
}

async function nextOrder() {
  const max = await db.fightEntry.aggregate({ _max: { order: true } });
  return (max._max.order ?? 0) + 1;
}

function refreshFight(trainerSlug?: string | null) {
  revalidatePath("/fight");
  if (trainerSlug) revalidateTrainerPages(trainerSlug);
}

export async function addPokemonToFight(formData: FormData): Promise<void> {
  const p = parseForm({ trainerSlug: z.string().optional(), pokemonId: id }, formData);

  const existing = await db.fightEntry.findUnique({ where: { pokemonId: p.pokemonId } });
  if (!existing) {
    await db.fightEntry.create({ data: { pokemonId: p.pokemonId, order: await nextOrder() } });
  }
  refreshFight(p.trainerSlug);
}

/** Fügt alle kampffähigen Team-Pokémon eines Trainers hinzu. */
export async function addTeamToFight(formData: FormData): Promise<void> {
  const p = parseForm({ trainerSlug: slug }, formData);
  const trainer = await db.trainer.findUniqueOrThrow({
    where: { slug: p.trainerSlug },
    include: {
      pokemons: {
        where: { status: "ACTIVE", fightEntry: null, condition: { not: "FNT" } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  let order = await nextOrder();
  for (const mon of trainer.pokemons) {
    await db.fightEntry.create({ data: { pokemonId: mon.id, order: order++ } });
  }
  refreshFight(p.trainerSlug);
}

export async function addWildPokemon(formData: FormData): Promise<void> {
  const p = parseForm(
    {
      speciesName: z.string().trim().min(1),
      level: z.coerce.number().int().min(1).max(100).default(5),
      nickname: z.string().default(""),
      count: z.coerce.number().int().min(1).max(6).default(1),
    },
    formData
  );

  const npc = await getNpcTrainer();
  const data = await buildPokemonData(p.speciesName, p.level, p.nickname);

  let order = await nextOrder();
  for (let i = 0; i < p.count; i++) {
    const mon = await db.pokemonInstance.create({
      data: {
        ...data,
        nickname: p.count > 1 ? `${p.nickname || "Wild"} ${i + 1}` : p.nickname,
        trainerId: npc.id,
        status: "ACTIVE",
      },
    });
    await db.fightEntry.create({ data: { pokemonId: mon.id, order: order++ } });
  }

  await db.fightLog.create({
    data: {
      kind: "info",
      text: `🌿 ${p.count > 1 ? `${p.count}× ` : ""}wildes ${displayMonName({ speciesName: data.speciesName, nickname: "" })} (Lv ${p.level}) erscheint!`,
    },
  });
  refreshFight();
}

/**
 * Entfernt einen Eintrag aus dem Kampf. Wilde Pokémon (NPC) werden dabei ganz gelöscht,
 * Pokémon von Spielern bleiben natürlich erhalten.
 */
export async function removeFightEntry(formData: FormData): Promise<void> {
  const p = parseForm({ entryId: id }, formData);
  const entry = await db.fightEntry.findUnique({
    where: { id: p.entryId },
    include: { pokemon: { include: { trainer: true } } },
  });
  if (!entry) return refreshFight();

  const config = await getConfig();
  if (config.activeEntryId === entry.id) {
    await db.fightConfig.update({ where: { id: CONFIG_ID }, data: { activeEntryId: "", turnNote: "" } });
  }

  if (entry.pokemon.trainer.isNpc) {
    await db.pokemonInstance.delete({ where: { id: entry.pokemonId } });
  } else {
    await db.fightEntry.delete({ where: { id: entry.id } });
  }
  refreshFight(entry.pokemon.trainer.isNpc ? null : entry.pokemon.trainer.slug);
}

export async function reorderFightEntries(entryIds: string[]): Promise<void> {
  const ids = z.array(z.string().min(1)).parse(entryIds);
  await db.$transaction(
    ids.map((entryId, idx) =>
      db.fightEntry.update({ where: { id: entryId }, data: { order: idx + 1 } })
    )
  );
  refreshFight();
}

/** Sortiert nach Init-Würfel (absteigend, Paralyse berücksichtigt), bei Gleichstand nach Basis-Init. */
export async function sortFightByInitiative(): Promise<void> {
  const entries = await db.fightEntry.findMany({ include: { pokemon: { include: { heldItem: true } } } });
  const sorted = entries.sort((a, b) => {
    const init = (e: typeof a) =>
      effectiveInit(asStats(e.pokemon.diceStats).speed, e.pokemon.condition, e.pokemon.heldItem?.slug, asStages(e.stages).speed ?? 0);
    const da = init(a);
    const dbb = init(b);
    if (dbb !== da) return dbb - da;
    return asStats(b.pokemon.baseStats).speed - asStats(a.pokemon.baseStats).speed;
  });
  await reorderFightEntries(sorted.map((e) => e.id));
}

/** Nächster Zug: springt zum nächsten kampffähigen Pokémon; am Ende beginnt eine neue Runde. */
export async function nextTurn(): Promise<void> {
  const config = await getConfig();
  const entries = await db.fightEntry.findMany({
    orderBy: { order: "asc" },
    include: { pokemon: { include: { heldItem: true } } },
  });
  const able = entries.filter((e) => e.pokemon.condition !== "FNT" && e.pokemon.hpCurrent > 0);
  if (able.length === 0) {
    await db.fightConfig.update({ where: { id: CONFIG_ID }, data: { activeEntryId: "", turnNote: "" } });
    return refreshFight();
  }

  let round = config.round;
  let next = able[0];

  if (config.activeEntryId) {
    const allIdx = entries.findIndex((e) => e.id === config.activeEntryId);
    // erstes kampffähiges Pokémon NACH dem aktuellen (auch wenn das aktuelle inzwischen KO ist)
    const after = entries.slice(allIdx + 1).find((e) => able.includes(e));
    if (allIdx >= 0 && after) {
      next = after;
    } else {
      round += 1;
      await db.fightLog.create({ data: { kind: "round", text: `— Runde ${round} —` } });
    }
  } else if (round === 1) {
    await db.fightLog.create({ data: { kind: "round", text: "— Runde 1 —" } });
  }

  const turnNote = await applyTurnStartEffects(next.pokemon, { weather: config.weather, terrain: config.terrain });

  await db.fightConfig.update({
    where: { id: CONFIG_ID },
    data: { activeEntryId: next.id, round, turnNote },
  });
  refreshFight(next.pokemon.trainerId ? await trainerSlugById(next.pokemon.trainerId) : null);
}

async function trainerSlugById(trainerId: string) {
  const t = await db.trainer.findUnique({ where: { id: trainerId }, select: { slug: true, isNpc: true } });
  return t && !t.isNpc ? t.slug : null;
}

/**
 * Wendet Effekte zu Beginn des Zugs an und liefert den Hinweistext für alle:
 *  - Status (Verbrennung/Gift …), Regeln: lib/conditions.ts
 *  - getragenes Item (Überreste, Giftschleim, Beeren, Erinnerungen), Regeln: lib/held-effects.ts
 */
async function applyTurnStartEffects(mon: {
  id: string;
  nickname: string;
  speciesName: string;
  condition: string;
  conditionTurns: number;
  hpCurrent: number;
  hpMax: number;
  types: unknown;
  heldItem: { slug: string; name: string } | null;
}, env?: BattleEnv): Promise<string> {
  const rule = conditionRule(mon.condition);
  const held = mon.heldItem ? HELD_EFFECTS[mon.heldItem.slug] : undefined;
  const types = Array.isArray(mon.types) ? (mon.types as string[]) : [];
  const envHp = envTurnHp(types, env);
  if (!rule && !held && envHp.length === 0) return "";

  const name = displayMonName(mon);
  const turn = mon.conditionTurns + 1;
  const notes: string[] = [];
  let hpCurrent = mon.hpCurrent;

  if (rule?.turnDamage && hpCurrent > 0) {
    const dmg = rule.turnDamage(mon.hpMax, turn);
    const before = hpCurrent;
    hpCurrent = Math.max(0, hpCurrent - dmg);
    notes.push(
      `${rule.icon} ${name} erleidet ${dmg} Schaden durch ${rule.name} (${before} → ${hpCurrent} KP)` +
        (hpCurrent === 0 ? " – K.O.!" : "")
    );
  }

  // Item: KP pro Zug (Überreste +2, Giftschleim ±2)
  if (held?.turnHp && hpCurrent > 0) {
    const types = Array.isArray(mon.types) ? (mon.types as string[]) : [];
    const change = held.turnHp(types);
    const before = hpCurrent;
    hpCurrent = Math.max(0, Math.min(mon.hpMax, hpCurrent + change));
    if (hpCurrent !== before) {
      notes.push(
        `🎒 ${mon.heldItem!.name}: ${name} ${change > 0 ? "+" : "−"}${Math.abs(hpCurrent - before)} KP (${before} → ${hpCurrent})` +
          (hpCurrent === 0 ? " – K.O.!" : "")
      );
    }
  }

  // Wetter & Feld: Sandsturm/Hagel-Schaden, Grasfeld-Heilung
  for (const e of envHp) {
    if (hpCurrent <= 0) break;
    const before = hpCurrent;
    hpCurrent = Math.max(0, Math.min(mon.hpMax, hpCurrent + e.change));
    if (hpCurrent !== before) {
      notes.push(
        `${e.label}: ${name} ${e.change > 0 ? "+" : "−"}${Math.abs(hpCurrent - before)} KP (${before} → ${hpCurrent})` +
          (hpCurrent === 0 ? " – K.O.!" : "")
      );
    }
  }

  if (rule && hpCurrent > 0) {
    const hint = turnHintFor(rule, turn);
    if (hint) notes.push(`${rule.icon} ${hint}`);
    if (rule.physicalDiceMod) {
      notes.push(`${rule.icon} Physische Attacken: ${String(rule.physicalDiceMod).replace("-", "−")} Schadenswürfel`);
    }
  }
  if (held?.reminder && hpCurrent > 0) notes.push(`🎒 ${held.reminder}`);

  await db.pokemonInstance.update({
    where: { id: mon.id },
    data:
      hpCurrent === 0
        ? { hpCurrent, condition: "FNT", conditionTurns: 0 }
        : { hpCurrent, ...(rule ? { conditionTurns: turn } : {}) },
  });

  // Beere, falls die KP jetzt auf der Hälfte oder darunter sind
  if (hpCurrent < mon.hpCurrent) {
    const note = await applyBerry({ ...mon, hpCurrent });
    if (note) notes.push(note);
  }

  return notes.join("\n");
}

export async function setActiveEntry(entryId: string): Promise<void> {
  await getConfig();
  await db.fightConfig.update({ where: { id: CONFIG_ID }, data: { activeEntryId: entryId, turnNote: "" } });
  refreshFight();
}

/** Setzt Runde & Zug zurück und leert das Log. Teilnehmer bleiben. */
export async function resetFight(): Promise<void> {
  await getConfig();
  await db.$transaction([
    db.fightConfig.update({
      where: { id: CONFIG_ID },
      data: { round: 1, activeEntryId: "", turnNote: "", weather: "NONE", terrain: "NONE" },
    }),
    db.fightLog.deleteMany({}),
  ]);
  refreshFight();
}

/** Beendet den Kampf: alle Einträge raus, wilde Pokémon gelöscht, Log geleert. */
export async function endFight(): Promise<void> {
  await getConfig();
  // Mega-Entwicklungen enden mit dem Kampf
  const megas = await db.pokemonInstance.findMany({
    where: { fightEntry: { isNot: null }, trainer: { isNpc: false }, NOT: { megaBase: { equals: Prisma.DbNull } } },
    select: { id: true },
  });
  for (const m of megas) await revertMega(m.id);

  await db.$transaction([
    db.pokemonInstance.deleteMany({ where: { trainer: { isNpc: true }, fightEntry: { isNot: null } } }),
    db.fightEntry.deleteMany({}),
    db.fightLog.deleteMany({}),
    db.fightConfig.update({
      where: { id: CONFIG_ID },
      data: { round: 1, activeEntryId: "", turnNote: "", weather: "NONE", terrain: "NONE" },
    }),
  ]);
  revalidateTrainerPages();
}

export async function clearFightLog(): Promise<void> {
  await db.fightLog.deleteMany({});
  refreshFight();
}

/** Wetter oder Feld für den Kampf setzen (für alle sichtbar). */
export async function setBattleEnv(input: { weather?: string; terrain?: string }): Promise<void> {
  const p = z
    .object({
      weather: z.enum(Object.keys(WEATHERS) as [string, ...string[]]).optional(),
      terrain: z.enum(Object.keys(TERRAINS) as [string, ...string[]]).optional(),
    })
    .parse(input);
  await getConfig();
  await db.fightConfig.update({ where: { id: CONFIG_ID }, data: p });
  refreshFight();
}

/** Statuswert-Stufe eines Pokémon im Kampf um ±1 ändern (oder mit reset alle zurücksetzen). */
export async function changeFightStage(input: { entryId: string; stat?: string; delta?: number; reset?: boolean }) {
  const p = z
    .object({
      entryId: z.string().min(1),
      stat: z.enum(STAGE_KEYS).optional(),
      delta: z.number().int().min(-1).max(1).optional(),
      reset: z.boolean().optional(),
    })
    .parse(input);
  const entry = await db.fightEntry.findUnique({ where: { id: p.entryId } });
  if (!entry) return;
  const stages = asStages(entry.stages);
  const oldSpeed = stages.speed ?? 0;
  let next: Record<string, number> = {};
  if (!p.reset && p.stat && p.delta) {
    const v = Math.max(-MAX_STAGE, Math.min(MAX_STAGE, (stages[p.stat] ?? 0) + p.delta));
    next = { ...stages, [p.stat]: v };
    if (v === 0) delete next[p.stat];
  }
  await db.fightEntry.update({ where: { id: entry.id }, data: { stages: next } });
  if ((next.speed ?? 0) !== oldSpeed) await repositionInFight(entry.pokemonId);
  refreshFight();
}
