"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { effectivenessLabel, rollDice, sum } from "@/lib/dice";
import { asMoves, asStats, displayMonName, prettyName, STAT_LABEL } from "@/lib/types";
import { DEFENSE_DIE, defenseReduction, type StatKey } from "@/lib/rules";
import { effectiveInit, effectivePowerDice } from "@/lib/conditions";
import { heldDefenseMods } from "@/lib/held-effects";
import { canStillEvolve } from "@/lib/held-triggers";

export type RollResult = {
  title: string;
  /** Grosse Zahl im Popup (sonst aus dem Titel abgeleitet) */
  big?: string;
  lines: string[];
  hit?: boolean;
  crit?: boolean;
  damage?: number;
  finalDamage?: number;
  targetPokemonId?: string;
  targetName?: string;
};

async function log(kind: string, result: RollResult) {
  await db.fightLog.create({
    data: { kind, text: result.title, detail: result.lines.join("\n") },
  });
  revalidatePath("/fight");
}

/**
 * Würfelt eine Attacke:
 *  - Treffer: 1d20 ≥ DC (aus Genauigkeit). Attacken ohne Genauigkeit treffen immer.
 *    20 = kritischer Treffer, 1 = Patzer.
 *  - Schaden: (Power-Würfel)d6. Mit Ziel wird der Typ-Multiplikator als Vorschlag verrechnet.
 */
export async function rollMove(input: {
  pokemonId: string;
  moveIndex: number;
  targetPokemonId?: string;
}): Promise<RollResult> {
  const p = z
    .object({
      pokemonId: z.string().min(1),
      moveIndex: z.number().int().min(0).max(3),
      targetPokemonId: z.string().optional(),
    })
    .parse(input);

  const mon = await db.pokemonInstance.findUniqueOrThrow({
    where: { id: p.pokemonId },
    include: { trainer: true, heldItem: true },
  });
  const move = asMoves(mon.moves)[p.moveIndex];
  if (!move) throw new Error("Attacke nicht gefunden.");

  const target = p.targetPokemonId
    ? await db.pokemonInstance.findUnique({ where: { id: p.targetPokemonId } })
    : null;

  const attacker = displayMonName(mon);
  const moveName = prettyName(move.name);
  const lines: string[] = [];
  const result: RollResult = {
    title: "",
    lines,
    targetPokemonId: target?.id,
    targetName: target ? displayMonName(target) : undefined,
  };

  // Treffer
  if (move.accuracyDc == null) {
    result.hit = true;
    lines.push("Treffer: automatisch (keine Genauigkeit)");
  } else {
    const [d20] = rollDice(1, 20);
    result.crit = d20 === 20;
    result.hit = d20 === 20 || (d20 !== 1 && d20 >= move.accuracyDc);
    lines.push(
      `Treffer: d20 = ${d20} vs DC ${move.accuracyDc} → ${
        d20 === 20 ? "KRITISCH! 💥" : d20 === 1 ? "Patzer 🙈" : result.hit ? "Treffer ✅" : "verfehlt ❌"
      }`
    );
  }

  // Schaden
  const powerDice = effectivePowerDice(move, mon.condition, mon.heldItem?.slug) ?? 0;
  if (result.hit && move.powerDice && powerDice > 0) {
    const dice = rollDice(powerDice, 6);
    result.damage = sum(dice);
    const mod = powerDice !== move.powerDice ? ` (statt ${move.powerDice}d6 wegen Status/Item)` : "";
    lines.push(`Schaden: ${powerDice}d6 = [${dice.join(", ")}] = ${result.damage}${mod}`);

    let mult = 1;
    const types = Array.isArray(mon.types) ? (mon.types as string[]) : [];
    if (types.includes(move.type)) lines.push("STAB: Attacke hat den Typ des Pokémon");

    if (target) {
      const matchups = (target.typeMatchups ?? {}) as Record<string, number>;
      mult = matchups[move.type] ?? 1;
      lines.push(`Gegen ${result.targetName}: ${effectivenessLabel(mult)}`);
    }
    result.finalDamage = Math.floor(result.damage * mult);
    if (mult !== 1) lines.push(`→ Vorschlag: ${result.finalDamage} Schaden`);
  } else if (result.hit && move.damageClass === "status") {
    lines.push("Status-Attacke – Effekt anwenden.");
  }
  if (move.flavorText) lines.push(`Effekt: ${move.flavorText}`);

  const vs = target ? ` → ${result.targetName}` : "";
  const outcome = !result.hit
    ? "verfehlt"
    : result.damage != null
      ? `${result.finalDamage ?? result.damage} Schaden${result.crit ? " (KRIT)" : ""}`
      : "trifft";
  result.title = `${attacker} (${mon.trainer.isNpc ? "wild" : mon.trainer.name}) setzt ${moveName} ein${vs}: ${outcome}`;

  await log("attack", result);
  return result;
}

/** Würfelt einen Wert des Pokémon: (Würfelstufe)d6. */
export async function rollStat(input: { pokemonId: string; statKey: StatKey }): Promise<RollResult> {
  const p = z
    .object({
      pokemonId: z.string().min(1),
      statKey: z.enum(["hp", "attack", "defense", "special-attack", "special-defense", "speed"]),
    })
    .parse(input);

  const mon = await db.pokemonInstance.findUniqueOrThrow({ where: { id: p.pokemonId }, include: { heldItem: true } });
  const base = asStats(mon.diceStats)[p.statKey];
  // Item-Boni (Evolith, Offensivweste, Wahlschal)
  let n = base;
  if (p.statKey === "defense" || p.statKey === "special-defense") {
    const mods = heldDefenseMods(mon.heldItem?.slug, await canStillEvolve(mon));
    n += p.statKey === "defense" ? mods.def : mods.spDef;
  } else if (p.statKey === "speed") {
    n = effectiveInit(base, "NONE", mon.heldItem?.slug);
  }

  // Verteidigung: pro Punkt ein d4 → Schadensreduktion
  if (p.statKey === "defense" || p.statKey === "special-defense") {
    const rolls = rollDice(n, DEFENSE_DIE);
    const reduction = defenseReduction(rolls);
    const result: RollResult = {
      title: `${displayMonName(mon)} verteidigt (${STAT_LABEL[p.statKey]}): −${reduction} Schaden`,
      big: `−${reduction}`,
      lines: [`${n}d4 = [${rolls.join(", ")}] → 3 = −1, 4 = −2 → −${reduction}`],
    };
    await log("roll", result);
    return result;
  }

  const dice = rollDice(n, 6);
  const total = sum(dice);
  const result: RollResult = {
    title: `${displayMonName(mon)} würfelt ${STAT_LABEL[p.statKey]}: ${total}`,
    lines: [`${n}d6 = [${dice.join(", ")}] = ${total}`],
  };
  await log("roll", result);
  return result;
}

/** Freier Wurf, z. B. 2d6+1 oder 1d20. */
export async function rollCustom(input: {
  count: number;
  sides: number;
  modifier?: number;
  label?: string;
}): Promise<RollResult> {
  const p = z
    .object({
      count: z.number().int().min(1).max(50),
      sides: z.number().int().min(2).max(1000),
      modifier: z.number().int().min(-100).max(100).default(0),
      label: z.string().max(60).default(""),
    })
    .parse(input);

  const dice = rollDice(p.count, p.sides);
  const total = sum(dice) + p.modifier;
  const mod = p.modifier ? (p.modifier > 0 ? `+${p.modifier}` : `${p.modifier}`) : "";
  const who = p.label.trim() ? `${p.label.trim()}: ` : "";
  const result: RollResult = {
    title: `🎲 ${who}${p.count}d${p.sides}${mod} = ${total}`,
    lines: [`[${dice.join(", ")}]${mod ? ` ${mod}` : ""} = ${total}`],
  };
  await log("roll", result);
  return result;
}
