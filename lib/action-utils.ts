import { revalidatePath } from "next/cache";
import { z } from "zod";

/**
 * Liest die Felder eines Zod-Objekts aus FormData und validiert sie.
 * Leere bzw. fehlende Felder werden zu `undefined`, damit `.default()` greift.
 */
export function parseForm<T extends z.ZodRawShape>(shape: T, formData: FormData) {
  const raw: Record<string, unknown> = {};
  for (const key of Object.keys(shape)) {
    const v = formData.get(key);
    raw[key] = v === null ? undefined : v;
  }
  return z.object(shape).parse(raw);
}

export function revalidateTrainerPages(trainerSlug?: string | null) {
  if (trainerSlug) revalidatePath(`/trainer/${trainerSlug}`);
  revalidatePath("/");
  revalidatePath("/dm");
  revalidatePath("/fight");
}

export const slug = z.string().min(1);
export const id = z.string().min(1);
