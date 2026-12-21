/**
 * Einmalige Übernahme der Item-Notizen der Live-Trainer ins Inventar (Zuordnung von Hand, Stand 21.12.2026).
 *
 *   npx tsx --env-file=.env.production-db scripts/migrate-prod-notes.ts           → Vorschau, ändert nichts
 *   npx tsx --env-file=.env.production-db scripts/migrate-prod-notes.ts --apply   → ausführen
 *
 * Sicher gegen doppeltes Ausführen: Ein Trainer wird nur umgestellt, wenn seine Notiz noch genau dem
 * Original entspricht.
 */
import { db } from "../lib/db";
import { ensureShopSeeded } from "../lib/shop-seed";

const APPLY = process.argv.includes("--apply");

/** Eigene Items, die es im Katalog nicht gibt (im Shop nicht käuflich, Spielleitung kann sie freischalten) */
const CUSTOM = {
  milkshake: { name: "Milkshake", categoryId: "potions", price: 500, effect: "heal:7", description: "Heilt 7 KP." },
  premierball: { name: "Premierball", categoryId: "balls", price: 1000, effect: "", description: "Ein seltener Ball zur Erinnerung an ein besonderes Ereignis." },
  altbernstein: { name: "Altbernstein", categoryId: "other", price: 0, effect: "", description: "Ein Fossil mit dem Erbgut eines Aerodactyl." },
} as const;

type Ref = { slug: string } | { custom: keyof typeof CUSTOM };
const s = (slug: string): Ref => ({ slug });
const c = (custom: keyof typeof CUSTOM): Ref => ({ custom });

const PLAN: { trainer: string; original: string; items: [Ref, number][]; newNote: string }[] = [
  {
    trainer: "Lexa Griffin",
    original:
      "Tränke: 1 Trank\r\nMilkshake: 3\r\nBälle:   Pokebälle, 1 Premierball\r\nBeeren: 1 Oranberry\r\ncoke schneeeee\r\nTMs: TM 36 Rock Tomb / Felsgrab\r\n        TM Giga Drain",
    items: [
      [s("potion"), 1],
      [c("milkshake"), 3],
      [s("poke-ball"), 5],
      [c("premierball"), 1],
      [s("oran-berry"), 1],
      [s("tm-rock-tomb"), 1],
      [s("tm-giga-drain"), 1],
    ],
    newNote: "coke schneeeee",
  },
  {
    trainer: "Selim the Slick",
    original:
      "Tränke: 1 Trank\r\nBälle: 15 Pokebälle, 1 Premierball\r\nBeeren: 1 Oranberry\r\nTMs: TM 36 Rock Tomb, TM Giga Drai\r\n10 Milkshakes (7HP) ",
    items: [
      [s("potion"), 1],
      [s("poke-ball"), 15],
      [c("premierball"), 1],
      [s("oran-berry"), 1],
      [s("tm-rock-tomb"), 1],
      [s("tm-giga-drain"), 1],
      [c("milkshake"), 10],
    ],
    newNote: "",
  },
  {
    trainer: "Markus Macadamia",
    original:
      "Tränke: 2 Trank 1 Milkshake\r\nBälle: 1 Pokebälle 1 Premierball\r\nBeeren: 1 Oranberry\r\nHeiler: 1 Para Heiler\r\nSonstiges: 1 Altbernstein (Aerodactyl) 1 Zigarette\r\nDubiose Flüssigkeit\r\nTMs: TM 36 Rock Tomb / Felsgrab\r\nTM08 Bodyslam \r\nTM19 Gigadrain",
    items: [
      [s("potion"), 2],
      [c("milkshake"), 1],
      [s("poke-ball"), 1],
      [c("premierball"), 1],
      [s("oran-berry"), 1],
      [s("paralyze-heal"), 1],
      [c("altbernstein"), 1],
      [s("tm-rock-tomb"), 1],
      [s("tm-body-slam"), 1],
      [s("tm-giga-drain"), 1],
    ],
    newNote: "Zigarette\nDubiose Flüssigkeit",
  },
];

/** Trainer, die nur die Spielleitung sehen soll */
const DM_ONLY = ["Act 3 (DM only)", "Legendaries (Spoiler Warning)"];

async function main() {
  if (APPLY) await ensureShopSeeded();
  const { SHOP_CATALOG } = await import("../lib/shop-catalog");
  const catalogName = new Map(SHOP_CATALOG.map((i) => [i.slug, i.name]));

  // Eigene Items anlegen (nur einmal)
  const customIds = new Map<string, string>();
  for (const [key, def] of Object.entries(CUSTOM)) {
    const existing = await db.shopItem.findFirst({ where: { custom: true, name: def.name } });
    if (existing) customIds.set(key, existing.id);
    else if (APPLY) {
      const created = await db.shopItem.create({
        data: { ...def, slug: `custom-${key}`, custom: true, enabled: false, sort: 10_000 },
      });
      customIds.set(key, created.id);
      console.log(`+ eigenes Item angelegt: ${def.name}`);
    } else console.log(`+ würde eigenes Item anlegen: ${def.name} (${def.description}, im Shop aus)`);
  }

  const label = (r: Ref) => ("slug" in r ? (catalogName.get(r.slug) ?? `?? ${r.slug}`) : CUSTOM[r.custom].name);

  for (const p of PLAN) {
    const t = await db.trainer.findFirst({ where: { name: p.trainer, isNpc: false } });
    console.log(`\n${p.trainer}`);
    if (!t) {
      console.log("   ⚠ Trainer nicht gefunden – übersprungen");
      continue;
    }
    if (t.itemsNote !== p.original) {
      console.log("   ⚠ Notiz wurde inzwischen geändert (oder schon umgewandelt) – übersprungen");
      continue;
    }
    for (const [r, q] of p.items) console.log(`   ✔ ${q}× ${label(r)}`);
    console.log(`   Notiz danach: ${p.newNote ? JSON.stringify(p.newNote) : "(leer)"}`);
    if (!APPLY) continue;

    const ops = [];
    for (const [r, qty] of p.items) {
      const item =
        "slug" in r
          ? await db.shopItem.findUniqueOrThrow({ where: { slug: r.slug } })
          : await db.shopItem.findUniqueOrThrow({ where: { id: customIds.get(r.custom)! } });
      ops.push(
        db.inventoryItem.upsert({
          where: { trainerId_itemId: { trainerId: t.id, itemId: item.id } },
          create: { trainerId: t.id, itemId: item.id, quantity: qty },
          update: { quantity: { increment: qty } },
        })
      );
    }
    ops.push(db.trainer.update({ where: { id: t.id }, data: { itemsNote: p.newNote } }));
    await db.$transaction(ops);
    console.log("   → übernommen");
  }

  console.log("");
  for (const name of DM_ONLY) {
    const t = await db.trainer.findFirst({ where: { name } });
    if (!t) console.log(`⚠ ${name} nicht gefunden`);
    else if (APPLY) {
      await db.trainer.update({ where: { id: t.id }, data: { dmOnly: true } });
      console.log(`🔒 ${name} → nur Spielleitung`);
    } else console.log(`🔒 würde auf „nur Spielleitung“ setzen: ${name}`);
  }
  console.log(APPLY ? "\nFertig." : "\nVORSCHAU – nichts geändert.");
}

main().finally(() => db.$disconnect());
