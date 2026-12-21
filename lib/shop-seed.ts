import { db } from "./db";
import { SHOP_CATALOG, SHOP_CATEGORIES } from "./shop-catalog";

/** Legt Kategorien & Standard-Items an, falls sie noch fehlen (vorhandene bleiben unverändert). */
export async function ensureShopSeeded() {
  const [catCount, itemCount] = await Promise.all([
    db.shopCategory.count(),
    db.shopItem.count({ where: { custom: false } }),
  ]);
  if (catCount >= SHOP_CATEGORIES.length && itemCount >= SHOP_CATALOG.length) return;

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
