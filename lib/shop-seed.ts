import { db } from "./db";
import { SHOP_CATALOG, SHOP_CATEGORIES } from "./shop-catalog";

/** Legt Kategorien & Standard-Items an, falls sie noch fehlen (vorhandene bleiben unverändert). */
export async function ensureShopSeeded() {
  await renameOldTms();
  await removeDroppedItems();
  const [catCount, itemCount] = await Promise.all([
    db.shopCategory.count(),
    db.shopItem.count({ where: { custom: false } }),
  ]);
  const catalogSlugs = SHOP_CATALOG.map((it) => it.slug);
  const known = await db.shopItem.count({ where: { custom: false, slug: { in: catalogSlugs } } });
  if (catCount >= SHOP_CATEGORIES.length && itemCount >= SHOP_CATALOG.length && known >= SHOP_CATALOG.length) return;

  await db.shopCategory.createMany({
    data: SHOP_CATEGORIES.map((c, i) => ({ id: c.id, name: c.name, enabled: c.enabled, sort: i })),
    skipDuplicates: true,
  });
  await db.shopItem.createMany({
    data: SHOP_CATALOG.map((it, i) => ({
      slug: it.slug,
      name: it.name,
      categoryId: it.category,
      price: it.price,
      enabled: it.enabled,
      effect: it.effect,
      spriteUrl: it.spriteUrl,
      description: it.description,
      sort: i,
    })),
    skipDuplicates: true,
  });
}

/** Einmalig: alte TM-Namen („TM Donnerblitz“) auf „TM126 Donnerblitz“ umstellen. */
async function renameOldTms() {
  const old = await db.shopItem.findMany({
    where: { custom: false, categoryId: "tms", name: { startsWith: "TM " } },
    select: { id: true, slug: true },
  });
  if (old.length === 0) return;
  const bySlug = new Map(SHOP_CATALOG.map((it) => [it.slug, it.name]));
  await db.$transaction(
    old.flatMap((it) => {
      const name = bySlug.get(it.slug);
      return name ? [db.shopItem.update({ where: { id: it.id }, data: { name } })] : [];
    })
  );
}

/**
 * Standard-Items, die aus dem Katalog gestrichen wurden (z. B. Spezialbälle), auch aus der DB entfernen.
 * Eigene Items (custom) bleiben. Inventar-Einträge werden dabei mitgelöscht, getragene Items abgelegt.
 */
async function removeDroppedItems() {
  const slugs = SHOP_CATALOG.map((it) => it.slug);
  await db.shopItem.deleteMany({ where: { custom: false, slug: { notIn: slugs } } });
}
