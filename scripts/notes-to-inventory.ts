/**
 * Wandelt Items aus den Trainer-Notizen ins Inventar um.
 *
 *   npx tsx --env-file=.env.production-db scripts/notes-to-inventory.ts           → nur Vorschau, ändert nichts
 *   npx tsx --env-file=.env.production-db scripts/notes-to-inventory.ts --apply   → umwandeln
 *
 * Erkannte Zeilen werden aus den Notizen entfernt, alles andere bleibt dort stehen.
 * Vorher unbedingt scripts/backup-db.mjs laufen lassen.
 */
import { db } from "../lib/db";
import { ensureShopSeeded } from "../lib/shop-seed";
import { SHOP_CATALOG } from "../lib/shop-catalog";

const APPLY = process.argv.includes("--apply");

type Item = { id: string; name: string; slug: string };

/** Kleinbuchstaben, ohne Akzente/Umlaute-Punkte, nur Buchstaben/Ziffern */
function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "");
}

/** Singular-Varianten deutscher/englischer Plurale: Tränke → trank, Bälle → ball, Beeren → beere */
function variants(key: string) {
  const out = new Set([key]);
  for (const suf of ["en", "e", "n", "s"]) if (key.length > 4 && key.endsWith(suf)) out.add(key.slice(0, -suf.length));
  return [...out];
}

function buildIndex(items: Item[]) {
  const index = new Map<string, Item>();
  const add = (k: string, it: Item) => {
    const n = norm(k);
    if (n && !index.has(n)) index.set(n, it);
  };
  for (const it of items) {
    add(it.name, it);
    add(it.slug, it);
    // „TM126 Donnerblitz“ auch als „TM Donnerblitz“ / „Donnerblitz TM“
    const tm = it.name.match(/^(TM|TR)\d+\s+(.+)$/);
    if (tm) {
      add(`${tm[1]} ${tm[2]}`, it);
      add(`${tm[2]} ${tm[1]}`, it);
      add(it.name.split(" ")[0], it);
    }
  }
  // gängige Schreibweisen
  const alias: Record<string, string> = {
    pokeball: "poke-ball",
    pokebal: "poke-ball",
    pokebll: "poke-ball",
    ball: "poke-ball",
    baelle: "poke-ball",
    greatball: "great-ball",
    ultraball: "ultra-ball",
    masterball: "master-ball",
    potion: "potion",
    hypertank: "hyper-potion",
    supertank: "super-potion",
  };
  for (const [k, slug] of Object.entries(alias)) {
    const it = items.find((i) => i.slug === slug);
    if (it && !index.has(k)) index.set(k, it);
  }
  return index;
}

function lookup(index: Map<string, Item>, text: string) {
  for (const v of variants(norm(text))) {
    const hit = index.get(v);
    if (hit) return hit;
  }
  return null;
}

/** „3x Pokéball“, „Pokéball x3“, „Pokéball: 3“, „Pokéball (3)“, „3 Pokébälle“, „- Trank“ */
function parseSegment(raw: string): { qty: number; name: string } | null {
  const s = raw.replace(/^[\s\-–•*·]+/, "").trim();
  if (!s) return null;
  const pats: [RegExp, number, number][] = [
    [/^(\d+)\s*[x×]?\s+(.+)$/i, 1, 2],
    [/^(\d+)\s*[x×]\s*(.+)$/i, 1, 2],
    [/^(.+?)\s*[x×]\s*(\d+)$/i, 2, 1],
    [/^(.+?)\s*:\s*(\d+)$/, 2, 1],
    [/^(.+?)\s*\((\d+)\)$/, 2, 1],
    [/^(.+?)\s+(\d+)$/, 2, 1],
  ];
  for (const [re, qi, ni] of pats) {
    const m = s.match(re);
    if (m) return { qty: parseInt(m[qi], 10), name: m[ni].trim() };
  }
  return { qty: 1, name: s };
}

async function main() {
  // Vorschau liest nur (Katalog aus dem Code), erst --apply legt den Shop in der DB an
  let items: Item[];
  if (APPLY) {
    await ensureShopSeeded();
    items = await db.shopItem.findMany({ select: { id: true, name: true, slug: true } });
  } else {
    items = SHOP_CATALOG.map((c) => ({ id: c.slug, name: c.name, slug: c.slug }));
  }
  const index = buildIndex(items);
  const trainers = await db.trainer.findMany({ where: { isNpc: false }, orderBy: { name: "asc" } });

  let total = 0;
  for (const t of trainers) {
    const note = t.itemsNote ?? "";
    if (!note.trim()) continue;
    const found = new Map<string, { item: Item; qty: number }>();
    const keptLines: string[] = [];
    const report: string[] = [];

    for (const line of note.split(/\r?\n/)) {
      if (!line.trim()) {
        keptLines.push(line);
        continue;
      }
      const keptSegs: string[] = [];
      for (const seg of line.split(/[,;]/)) {
        const p = parseSegment(seg);
        const item = p && p.qty > 0 ? lookup(index, p.name) : null;
        if (p && item) {
          const prev = found.get(item.id);
          found.set(item.id, { item, qty: (prev?.qty ?? 0) + p.qty });
          report.push(`   ✔ „${seg.trim()}“ → ${p.qty}× ${item.name}`);
        } else if (seg.trim()) {
          keptSegs.push(seg.trim());
          report.push(`   · „${seg.trim()}“ bleibt in den Notizen`);
        }
      }
      if (keptSegs.length) keptLines.push(keptSegs.join(", "));
    }

    console.log(`\n${t.name}`);
    console.log(report.join("\n"));
    if (found.size === 0) continue;
    total += found.size;

    if (APPLY) {
      const newNote = keptLines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
      await db.$transaction([
        ...[...found.values()].map(({ item, qty }) =>
          db.inventoryItem.upsert({
            where: { trainerId_itemId: { trainerId: t.id, itemId: item.id } },
            create: { trainerId: t.id, itemId: item.id, quantity: qty },
            update: { quantity: { increment: qty } },
          })
        ),
        db.trainer.update({ where: { id: t.id }, data: { itemsNote: newNote } }),
      ]);
      console.log("   → ins Inventar übernommen");
    }
  }
  console.log(
    APPLY
      ? `\nFertig: ${total} Item-Einträge übernommen.`
      : `\nVORSCHAU – nichts geändert. ${total} Item-Einträge würden übernommen. Mit --apply ausführen.`
  );
}

main().finally(() => db.$disconnect());
