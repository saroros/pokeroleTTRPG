"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { id, parseForm, revalidateTrainerPages, slug } from "@/lib/action-utils";
import { parseEffect } from "@/lib/shop";
import { fetchMoveByName, machineMoves, toStoredMove } from "@/lib/pokeapi";
import { asMoves, displayMonName, prettyName } from "@/lib/types";
import { baseSpeciesName, megaEvolve, revertMega } from "@/lib/mega";
import { heldInitMod } from "@/lib/held-effects";
import { repositionInFight } from "@/lib/fight-order";

function refreshShop(trainerSlug?: string | null) {
  revalidatePath("/shop");
  revalidatePath("/dm/shop");
  revalidateTrainerPages(trainerSlug);
}

async function trainerSlugForInventory(inventoryId: string) {
  const inv = await db.inventoryItem.findUnique({
    where: { id: inventoryId },
    select: { trainer: { select: { slug: true } } },
  });
  return inv?.trainer.slug ?? null;
}

/** Nimmt 1 Stück aus dem Inventar (löscht den Eintrag bei 0). */
async function consumeOne(inventoryId: string) {
  const inv = await db.inventoryItem.update({
    where: { id: inventoryId },
    data: { quantity: { decrement: 1 } },
  });
  if (inv.quantity <= 0) await db.inventoryItem.delete({ where: { id: inventoryId } });
}

async function addToInventory(trainerId: string, itemId: string, quantity: number) {
  await db.inventoryItem.upsert({
    where: { trainerId_itemId: { trainerId, itemId } },
    create: { trainerId, itemId, quantity },
    update: { quantity: { increment: quantity } },
  });
}

/* ------------------------------------------------------------------ */
/* Spielleitung: Shop verwalten                                        */
/* ------------------------------------------------------------------ */

export async function setShopOpen(open: boolean): Promise<void> {
  await db.fightConfig.upsert({
    where: { id: "global" },
    create: { id: "global", shopOpen: open },
    update: { shopOpen: open },
  });
  refreshShop();
  revalidatePath("/dm");
}

export async function setCategoryEnabled(categoryId: string, enabled: boolean): Promise<void> {
  await db.shopCategory.update({ where: { id: z.string().min(1).parse(categoryId) }, data: { enabled } });
  refreshShop();
}

/** Alle Items einer Kategorie ein- oder ausschalten. */
export async function setCategoryItemsEnabled(categoryId: string, enabled: boolean): Promise<void> {
  await db.shopItem.updateMany({ where: { categoryId: z.string().min(1).parse(categoryId) }, data: { enabled } });
  refreshShop();
}

/** Einheitlicher Preis für eine ganze Kategorie. */
export async function setCategoryPrice(categoryId: string, price: number): Promise<void> {
  const p = z.object({ categoryId: z.string().min(1), price: z.number().int().min(0).max(10_000_000) }).parse({ categoryId, price });
  await db.shopItem.updateMany({ where: { categoryId: p.categoryId }, data: { price: p.price } });
  refreshShop();
}

export async function updateShopItem(input: { itemId: string; price?: number; enabled?: boolean }): Promise<void> {
  const p = z
    .object({
      itemId: z.string().min(1),
      price: z.number().int().min(0).max(10_000_000).optional(),
      enabled: z.boolean().optional(),
    })
    .parse(input);
  await db.shopItem.update({
    where: { id: p.itemId },
    data: { ...(p.price != null ? { price: p.price } : {}), ...(p.enabled != null ? { enabled: p.enabled } : {}) },
  });
  refreshShop();
}

/** Eigenes Item anlegen (z. B. Spezial-Item der Kampagne). */
export async function createCustomItem(formData: FormData): Promise<void> {
  const p = parseForm(
    {
      name: z.string().trim().min(1).max(60),
      categoryId: z.string().min(1),
      price: z.coerce.number().int().min(0).default(0),
      description: z.string().max(300).default(""),
      effect: z.string().max(60).default(""),
    },
    formData
  );
  const base = p.name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  await db.shopItem.create({
    data: {
      slug: `custom-${base || "item"}-${Date.now().toString(36)}`,
      name: p.name,
      categoryId: p.categoryId,
      price: p.price,
      description: p.description,
      effect: p.effect,
      custom: true,
      sort: 10_000,
    },
  });
  refreshShop();
}

export async function deleteCustomItem(itemId: string): Promise<void> {
  const item = await db.shopItem.findUniqueOrThrow({ where: { id: z.string().min(1).parse(itemId) } });
  if (!item.custom) throw new Error("Standard-Items können nur ausgeblendet werden.");
  await db.shopItem.delete({ where: { id: item.id } });
  refreshShop();
}

/* ------------------------------------------------------------------ */
/* Kaufen                                                              */
/* ------------------------------------------------------------------ */

export type BuyResult = { ok: true; money: number } | { ok: false; error: string };

export async function buyItem(input: { trainerSlug: string; itemId: string; quantity: number }): Promise<BuyResult> {
  const p = z
    .object({ trainerSlug: z.string().min(1), itemId: z.string().min(1), quantity: z.number().int().min(1).max(99) })
    .parse(input);

  const [config, item, trainer] = await Promise.all([
    db.fightConfig.findUnique({ where: { id: "global" } }),
    db.shopItem.findUnique({ where: { id: p.itemId }, include: { category: true } }),
    db.trainer.findUnique({ where: { slug: p.trainerSlug } }),
  ]);
  if (config && !config.shopOpen) return { ok: false, error: "Der Shop ist gerade geschlossen." };
  if (!item || !item.enabled || !item.category.enabled) return { ok: false, error: "Dieses Item gibt es gerade nicht." };
  if (!trainer) return { ok: false, error: "Trainer nicht gefunden." };

  const total = item.price * p.quantity;
  if (trainer.money < total) {
    return { ok: false, error: `Zu wenig Geld: ${total} $ nötig, ${trainer.name} hat ${trainer.money} $.` };
  }

  const updated = await db.$transaction(async (tx) => {
    // Geld nur abziehen, wenn es (noch) reicht – schützt vor Doppelklicks
    const res = await tx.trainer.updateMany({
      where: { id: trainer.id, money: { gte: total } },
      data: { money: { decrement: total } },
    });
    if (res.count === 0) throw new Error("Zu wenig Geld.");
    await tx.inventoryItem.upsert({
      where: { trainerId_itemId: { trainerId: trainer.id, itemId: item.id } },
      create: { trainerId: trainer.id, itemId: item.id, quantity: p.quantity },
      update: { quantity: { increment: p.quantity } },
    });
    return tx.trainer.findUniqueOrThrow({ where: { id: trainer.id }, select: { money: true } });
  });

  refreshShop(trainer.slug);
  return { ok: true, money: updated.money };
}

/* ------------------------------------------------------------------ */
/* Inventar                                                            */
/* ------------------------------------------------------------------ */

/** Item gratis hinzufügen (gefunden / geschenkt). */
export async function addInventoryItem(formData: FormData): Promise<void> {
  const p = parseForm(
    { trainerSlug: slug, itemId: id, quantity: z.coerce.number().int().min(1).max(99).default(1) },
    formData
  );
  const trainer = await db.trainer.findUniqueOrThrow({ where: { slug: p.trainerSlug } });
  await addToInventory(trainer.id, p.itemId, p.quantity);
  refreshShop(p.trainerSlug);
}

/** Anzahl ändern (+1 / −1). Bei 0 verschwindet das Item. */
export async function changeInventoryQuantity(inventoryId: string, delta: number): Promise<void> {
  const p = z.object({ inventoryId: z.string().min(1), delta: z.number().int().min(-99).max(99) }).parse({ inventoryId, delta });
  const trainerSlug = await trainerSlugForInventory(p.inventoryId);
  const inv = await db.inventoryItem.update({
    where: { id: p.inventoryId },
    data: { quantity: { increment: p.delta } },
  });
  if (inv.quantity <= 0) await db.inventoryItem.delete({ where: { id: inv.id } });
  refreshShop(trainerSlug);
}

/** Item an einem Pokémon anwenden (Trank, Status-Heilung, Beleber, TM). Tränke & Co. werden verbraucht, TMs bleiben. */
export async function applyItemToPokemon(input: {
  inventoryId: string;
  pokemonId: string;
  replaceIndex?: number;
}): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const p = z
    .object({
      inventoryId: z.string().min(1),
      pokemonId: z.string().min(1),
      replaceIndex: z.number().int().min(0).max(3).optional(),
    })
    .parse(input);

  const inv = await db.inventoryItem.findUnique({
    where: { id: p.inventoryId },
    include: { item: true, trainer: true },
  });
  if (!inv || inv.quantity < 1) return { ok: false, error: "Item nicht (mehr) im Inventar." };
  const mon = await db.pokemonInstance.findUnique({ where: { id: p.pokemonId } });
  if (!mon || mon.trainerId !== inv.trainerId) return { ok: false, error: "Pokémon gehört nicht zu diesem Trainer." };

  const name = displayMonName(mon);
  const effect = parseEffect(inv.item.effect);
  let message = "";

  switch (effect.kind) {
    case "heal": {
      if (mon.condition === "FNT" || mon.hpCurrent === 0) return { ok: false, error: `${name} ist K.O. – dafür braucht es einen Beleber.` };
      if (mon.hpCurrent >= mon.hpMax) return { ok: false, error: `${name} hat schon volle KP.` };
      const hp = Math.min(mon.hpMax, mon.hpCurrent + effect.amount);
      await db.pokemonInstance.update({ where: { id: mon.id }, data: { hpCurrent: hp } });
      message = `${inv.item.name}: ${name} ${mon.hpCurrent} → ${hp} KP`;
      break;
    }
    case "revive": {
      if (mon.condition !== "FNT" && mon.hpCurrent > 0) return { ok: false, error: `${name} ist nicht K.O.` };
      const hp = Math.max(1, Math.ceil((mon.hpMax * effect.percent) / 100));
      await db.pokemonInstance.update({
        where: { id: mon.id },
        data: { hpCurrent: hp, condition: "NONE", conditionTurns: 0 },
      });
      message = `${inv.item.name}: ${name} ist wieder fit (${hp} KP)`;
      break;
    }
    case "cure": {
      const ok =
        mon.condition !== "NONE" &&
        mon.condition !== "FNT" &&
        (effect.conditions === "ALL" || effect.conditions.includes(mon.condition));
      if (!ok) return { ok: false, error: `${inv.item.name} hilft ${name} gerade nicht (Zustand: ${mon.condition}).` };
      await db.pokemonInstance.update({ where: { id: mon.id }, data: { condition: "NONE", conditionTurns: 0 } });
      message = `${inv.item.name}: ${name} ist geheilt`;
      break;
    }
    case "tm": {
      const moves = asMoves(mon.moves);
      if (moves.some((m) => m.name === effect.move)) return { ok: false, error: `${name} kennt ${prettyName(effect.move)} schon.` };
      const learnable = await machineMoves(baseSpeciesName(mon));
      if (!learnable.has(effect.move)) {
        return { ok: false, error: `${name} kann ${prettyName(effect.move)} nicht per TM lernen.` };
      }
      const mv = toStoredMove(await fetchMoveByName(effect.move));
      let next = [...moves];
      if (moves.length < 4) next.push(mv);
      else if (p.replaceIndex != null) next[p.replaceIndex] = mv;
      else return { ok: false, error: "4 Attacken – wähle, welche ersetzt wird." };
      next = next.slice(0, 4);
      await db.pokemonInstance.update({ where: { id: mon.id }, data: { moves: next } });
      message = `${name} hat ${prettyName(effect.move)} gelernt!`;
      break;
    }
    default:
      return { ok: false, error: `${inv.item.name} kann man nicht anwenden – aber man kann es tragen lassen.` };
  }

  // TMs sind wiederverwendbar – alles andere wird verbraucht
  if (effect.kind !== "tm") await consumeOne(inv.id);
  refreshShop(inv.trainer.slug);
  return { ok: true, message };
}

/* ------------------------------------------------------------------ */
/* Getragenes Item & Mega                                              */
/* ------------------------------------------------------------------ */

/** Gibt einem Pokémon ein Item aus dem Inventar. Ein altes Item kommt zurück ins Inventar. */
export async function equipItem(input: { inventoryId: string; pokemonId: string }): Promise<void> {
  const p = z.object({ inventoryId: z.string().min(1), pokemonId: z.string().min(1) }).parse(input);
  const inv = await db.inventoryItem.findUniqueOrThrow({ where: { id: p.inventoryId }, include: { trainer: true } });
  const mon = await db.pokemonInstance.findUniqueOrThrow({ where: { id: p.pokemonId } });
  if (mon.trainerId !== inv.trainerId) throw new Error("Pokémon gehört nicht zu diesem Trainer.");
  if (mon.megaBase) throw new Error("Während der Mega-Entwicklung kann das Item nicht gewechselt werden.");

  const oldSlug = mon.heldItemId
    ? (await db.shopItem.findUnique({ where: { id: mon.heldItemId }, select: { slug: true } }))?.slug
    : null;
  const newItem = await db.shopItem.findUniqueOrThrow({ where: { id: inv.itemId }, select: { slug: true, effect: true } });
  if (parseEffect(newItem.effect).kind === "tm") throw new Error("TMs können nicht getragen werden.");

  if (mon.heldItemId) await addToInventory(mon.trainerId, mon.heldItemId, 1);
  await db.pokemonInstance.update({ where: { id: mon.id }, data: { heldItemId: inv.itemId } });
  await consumeOne(inv.id);
  if (heldInitMod(oldSlug) !== heldInitMod(newItem.slug)) await repositionInFight(mon.id);
  refreshShop(inv.trainer.slug);
}

/** Nimmt dem Pokémon das Item ab und legt es ins Inventar. */
export async function unequipItem(pokemonId: string): Promise<void> {
  const mon = await db.pokemonInstance.findUniqueOrThrow({
    where: { id: z.string().min(1).parse(pokemonId) },
    include: { trainer: true, heldItem: true },
  });
  if (!mon.heldItemId) return;
  if (mon.megaBase) throw new Error("Erst die Mega-Entwicklung zurücknehmen.");
  await addToInventory(mon.trainerId, mon.heldItemId, 1);
  await db.pokemonInstance.update({ where: { id: mon.id }, data: { heldItemId: null } });
  if (heldInitMod(mon.heldItem?.slug)) await repositionInFight(mon.id);
  refreshShop(mon.trainer.slug);
}

export async function megaEvolvePokemon(pokemonId: string): Promise<void> {
  const mon = await megaEvolve(z.string().min(1).parse(pokemonId));
  const trainer = await db.trainer.findUnique({ where: { id: mon.trainerId }, select: { slug: true } });
  revalidateTrainerPages(trainer?.slug);
}

export async function revertMegaPokemon(pokemonId: string): Promise<void> {
  const mon = await revertMega(z.string().min(1).parse(pokemonId));
  if (!mon) return;
  const trainer = await db.trainer.findUnique({ where: { id: mon.trainerId }, select: { slug: true } });
  revalidateTrainerPages(trainer?.slug);
}
