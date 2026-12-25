"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { buyItem } from "@/app/actions/shop";

type ShopItemView = {
  id: string;
  name: string;
  price: number;
  spriteUrl: string;
  description: string;
  effect: string;
};
type Category = { id: string; name: string; items: ShopItemView[] };
type TrainerView = { name: string; slug: string; money: number };

const STORAGE_KEY = "shop-trainer";

export default function ShopView({
  initialTrainer,
  trainers,
  categories,
}: {
  initialTrainer: string;
  trainers: TrainerView[];
  categories: Category[];
}) {
  const router = useRouter();
  // Der gewählte Trainer steht in der URL (?trainer=…)
  const slug = initialTrainer;
  const [query, setQuery] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const choose = (s: string) => {
    window.localStorage.setItem(STORAGE_KEY, s);
    router.replace(s ? `/shop?trainer=${s}` : "/shop", { scroll: false });
  };

  // Zuletzt gewählten Trainer wiederherstellen
  useEffect(() => {
    if (slug) return;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && trainers.some((t) => t.slug === saved)) router.replace(`/shop?trainer=${saved}`, { scroll: false });
  }, [slug, trainers, router]);

  const trainer = trainers.find((t) => t.slug === slug);
  const q = query.trim().toLowerCase();

  return (
    <>
      <div className="shop-bar" style={{ marginTop: 16 }}>
        <span className="small muted desktop-only">Einkaufen für</span>
        <select value={slug} onChange={(e) => choose(e.target.value)} style={{ fontSize: 15 }}>
          <option value="">— Trainer wählen —</option>
          {trainers.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.name}
            </option>
          ))}
        </select>
        {trainer ? (
          <>
            <span className="shop-money">{trainer.money} $</span>
            <Link href={`/trainer/${trainer.slug}`} className="small muted">
              → Inventar<span className="desktop-only"> von {trainer.name}</span>
            </Link>
          </>
        ) : null}
        <span className="spacer" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Suchen…" className="shop-search" style={{ width: 200 }} />
      </div>

      {msg ? (
        <div className={`inv-msg ${msg.ok ? "ok" : "err"}`} style={{ marginTop: 10 }} onClick={() => setMsg(null)}>
          {msg.text}
        </div>
      ) : null}

      {categories.length === 0 ? <p className="muted" style={{ marginTop: 16 }}>Gerade gibt es nichts zu kaufen.</p> : null}

      {categories.map((c) => {
        const items = q ? c.items.filter((i) => i.name.toLowerCase().includes(q)) : c.items;
        if (items.length === 0) return null;
        return (
          <section key={c.id} className="shop-cat">
            <h2>{c.name}</h2>
            <div className="shop-grid">
              {items.map((i) => (
                <ShopItemCard key={i.id} item={i} trainer={trainer} onResult={setMsg} />
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}

function ShopItemCard({
  item,
  trainer,
  onResult,
}: {
  item: ShopItemView;
  trainer: TrainerView | undefined;
  onResult: (m: { ok: boolean; text: string }) => void;
}) {
  const [qty, setQty] = useState(1);
  const [pending, start] = useTransition();
  const total = item.price * qty;
  const affordable = !!trainer && trainer.money >= total;

  return (
    <div className={`shop-item${trainer && !affordable ? " too-expensive" : ""}`} title={item.description}>
      {item.spriteUrl ? <img src={item.spriteUrl} alt="" width={40} height={40} /> : <span className="inv-noimg">◆</span>}
      <div>
        <b>{item.name}</b>
        <div className="price">{item.price} $</div>
        {item.effect ? <div className="tiny muted">{item.effect}</div> : null}
      </div>
      <div className="buy">
        <input
          type="number"
          min={1}
          max={99}
          value={qty}
          onChange={(e) => setQty(Math.max(1, Math.min(99, parseInt(e.target.value || "1", 10))))}
          style={{ width: 56 }}
          aria-label="Anzahl"
        />
        <button
          type="button"
          className="btn-primary"
          disabled={pending || !affordable}
          title={!trainer ? "Erst oben einen Trainer wählen" : !affordable ? "Zu wenig Geld" : `${total} $`}
          onClick={() =>
            start(async () => {
              const r = await buyItem({ trainerSlug: trainer!.slug, itemId: item.id, quantity: qty });
              onResult(
                r.ok
                  ? { ok: true, text: `${trainer!.name} hat ${qty}× ${item.name} gekauft (−${total} $, Rest ${r.money} $).` }
                  : { ok: false, text: r.error }
              );
              if (r.ok) setQty(1);
            })
          }
        >
          {pending ? "…" : qty > 1 ? `Kaufen (${total} $)` : "Kaufen"}
        </button>
      </div>
    </div>
  );
}
