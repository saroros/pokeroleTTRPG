export const dynamic = "force-dynamic";

import Link from "next/link";
import { db } from "@/lib/db";
import { ensureShopSeeded } from "@/lib/shop-seed";
import { effectLabel } from "@/lib/shop";
import ShopAdmin from "./ShopAdmin";

export default async function ShopAdminPage() {
  await ensureShopSeeded();
  const [config, categories] = await Promise.all([
    db.fightConfig.findUnique({ where: { id: "global" } }),
    db.shopCategory.findMany({
      orderBy: { sort: "asc" },
      include: { items: { orderBy: [{ sort: "asc" }, { name: "asc" }] } },
    }),
  ]);

  return (
    <main>
      <div className="row-between">
        <h1>🛒 Shop verwalten</h1>
        <div className="row">
          <Link href="/shop">
            <button type="button">Shop ansehen →</button>
          </Link>
          <Link href="/dm">
            <button type="button" className="btn-ghost">
              ← Spielleitung
            </button>
          </Link>
        </div>
      </div>
      <p className="muted" style={{ marginTop: 8 }}>
        Ganze Kategorien ein-/ausschalten, Preise für eine Kategorie oder einzelne Items setzen, eigene Items anlegen.
        Spieler sehen nur eingeschaltete Kategorien &amp; Items.
      </p>

      <ShopAdmin
        shopOpen={config?.shopOpen ?? true}
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          enabled: c.enabled,
          items: c.items.map((i) => ({
            id: i.id,
            name: i.name,
            price: i.price,
            enabled: i.enabled,
            custom: i.custom,
            spriteUrl: i.spriteUrl,
            effect: effectLabel(i.effect),
          })),
        }))}
      />
    </main>
  );
}
