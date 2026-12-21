export const dynamic = "force-dynamic";

import { db } from "@/lib/db";
import { ensureShopSeeded } from "@/lib/shop-seed";
import { effectLabel } from "@/lib/shop";
import ShopView from "./ShopView";

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ trainer?: string }> }) {
  const { trainer } = await searchParams;
  await ensureShopSeeded();

  const [config, categories, trainers] = await Promise.all([
    db.fightConfig.findUnique({ where: { id: "global" } }),
    db.shopCategory.findMany({
      where: { enabled: true },
      orderBy: { sort: "asc" },
      include: { items: { where: { enabled: true }, orderBy: [{ sort: "asc" }, { name: "asc" }] } },
    }),
    db.trainer.findMany({
      // Spielleitungs-Trainer nur, wenn direkt von ihrer Seite aus geöffnet
      where: { isNpc: false, OR: [{ dmOnly: false }, ...(trainer ? [{ slug: trainer }] : [])] },
      orderBy: { name: "asc" },
      select: { name: true, slug: true, money: true },
    }),
  ]);

  const shopOpen = config?.shopOpen ?? true;

  return (
    <main>
      <h1>🛒 Shop</h1>
      {!shopOpen ? (
        <div className="shop-closed">
          <b>Der Shop ist gerade geschlossen.</b> Die Spielleitung öffnet ihn, sobald ihr in der Stadt seid.
        </div>
      ) : (
        <ShopView
          initialTrainer={trainer ?? ""}
          trainers={trainers}
          categories={categories
            .filter((c) => c.items.length > 0)
            .map((c) => ({
              id: c.id,
              name: c.name,
              items: c.items.map((i) => ({
                id: i.id,
                name: i.name,
                price: i.price,
                spriteUrl: i.spriteUrl,
                description: i.description,
                effect: effectLabel(i.effect),
              })),
            }))}
        />
      )}
    </main>
  );
}
