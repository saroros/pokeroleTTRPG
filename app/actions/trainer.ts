"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { parseForm, revalidateTrainerPages, slug } from "@/lib/action-utils";

function slugify(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function createTrainer(formData: FormData): Promise<void> {
  const p = parseForm(
    {
      name: z.string().trim().min(1),
      money: z.coerce.number().int().min(0).default(0),
      itemsNote: z.string().default(""),
      dmOnly: z.string().optional(),
    },
    formData
  );

  const baseSlug = slugify(p.name) || "trainer";
  const trainer = await db.trainer.create({
    data: {
      name: p.name,
      slug: `${baseSlug}-${crypto.randomBytes(3).toString("hex")}`,
      editKey: crypto.randomUUID(),
      money: p.money,
      itemsNote: p.itemsNote,
      dmOnly: p.dmOnly === "1",
    },
  });

  revalidatePath("/");
  revalidatePath("/dm");
  redirect(`/trainer/${trainer.slug}`);
}

export async function deleteTrainer(formData: FormData): Promise<void> {
  const p = parseForm({ trainerSlug: slug }, formData);

  // Pokémon & Kampf-Einträge werden per Cascade mitgelöscht
  const t = await db.trainer.delete({ where: { slug: p.trainerSlug } });

  revalidateTrainerPages();
  redirect(t.dmOnly ? "/dm" : "/");
}

/** Trainer für die Spieler sichtbar machen oder verstecken (nur Spielleitung). */
export async function setTrainerDmOnly(trainerSlug: string, dmOnly: boolean): Promise<void> {
  const s = slug.parse(trainerSlug);
  await db.trainer.update({ where: { slug: s }, data: { dmOnly } });
  revalidateTrainerPages(s);
}

export async function updateTrainerLevel(formData: FormData): Promise<void> {
  const p = parseForm(
    { trainerSlug: slug, level: z.coerce.number().int().min(1).max(100) },
    formData
  );
  await db.trainer.update({ where: { slug: p.trainerSlug }, data: { level: p.level } });
  revalidateTrainerPages(p.trainerSlug);
}

export async function incrementTrainerLevel(formData: FormData): Promise<void> {
  const p = parseForm({ trainerSlug: slug }, formData);
  await db.trainer.update({
    where: { slug: p.trainerSlug },
    data: { level: { increment: 1 } },
  });
  revalidateTrainerPages(p.trainerSlug);
}

export async function updateTrainerItemsAndMoney(formData: FormData): Promise<void> {
  const p = parseForm(
    {
      trainerSlug: slug,
      itemsNote: z.string().optional(),
      money: z.coerce.number().int().optional(),
    },
    formData
  );
  // Nur geänderte Felder speichern (sonst überschreibt ein offener Tab z. B. Geld nach einem Shop-Kauf)
  await db.trainer.update({
    where: { slug: p.trainerSlug },
    data: {
      ...(p.itemsNote != null ? { itemsNote: p.itemsNote } : {}),
      ...(p.money != null ? { money: p.money } : {}),
    },
  });
  revalidateTrainerPages(p.trainerSlug);
}

export async function saveCharacterSheet(formData: FormData): Promise<void> {
  const p = parseForm(
    {
      trainerSlug: slug,
      characterSheet: z.string().default("{}"),
      backstory: z.string().default(""),
      favoriteLegendary: z.string().default(""),
    },
    formData
  );

  let sheet: object = {};
  try {
    sheet = JSON.parse(p.characterSheet || "{}");
  } catch {
    sheet = {};
  }

  await db.trainer.update({
    where: { slug: p.trainerSlug },
    data: {
      characterSheet: sheet,
      backstory: p.backstory,
      favoriteLegendary: p.favoriteLegendary,
    },
  });
  revalidateTrainerPages(p.trainerSlug);
}

/** Geld an mehrere Trainer verteilen (negativ = abziehen, nie unter 0). Liefert die neuen Kontostände. */
export async function giveMoney(input: { trainerSlugs: string[]; amount: number }) {
  const p = z
    .object({
      trainerSlugs: z.array(z.string().min(1)).min(1, "Mindestens einen Trainer wählen."),
      amount: z.number().int().min(-1_000_000).max(1_000_000).refine((n) => n !== 0, "Betrag fehlt."),
    })
    .parse(input);

  const trainers = await db.trainer.findMany({ where: { slug: { in: p.trainerSlugs }, isNpc: false } });
  const result = await db.$transaction(
    trainers.map((t) =>
      db.trainer.update({
        where: { id: t.id },
        data: { money: Math.max(0, t.money + p.amount) },
        select: { name: true, money: true, slug: true },
      })
    )
  );
  for (const t of result) revalidateTrainerPages(t.slug);
  revalidatePath("/shop");
  return result.map((t) => ({ name: t.name, money: t.money }));
}
