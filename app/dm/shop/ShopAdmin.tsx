"use client";

import { useOptimistic, useState, useTransition } from "react";
import {
  createCustomItem,
  deleteCustomItem,
  setCategoryEnabled,
  setCategoryItemsEnabled,
  setCategoryPrice,
  setShopOpen,
  updateShopItem,
} from "@/app/actions/shop";

type AdminItem = {
  id: string;
  name: string;
  price: number;
  enabled: boolean;
  custom: boolean;
  spriteUrl: string;
  effect: string;
};
type AdminCategory = { id: string; name: string; enabled: boolean; items: AdminItem[] };

export default function ShopAdmin({ shopOpen: shopOpenProp, categories }: { shopOpen: boolean; categories: AdminCategory[] }) {
  const [pending, start] = useTransition();
  const [shopOpen, setShopOpenOpt] = useOptimistic(shopOpenProp);
  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      try {
        await fn();
      } catch (e) {
        alert(e instanceof Error ? e.message : String(e));
      }
    });

  return (
    <>
      <section className="panel" style={{ marginTop: 16 }}>
        <label className="switch" style={{ fontSize: 16 }}>
          <input type="checkbox" checked={shopOpen} disabled={pending} onChange={(e) => {
            const v = e.target.checked;
            run(async () => {
              setShopOpenOpt(v);
              await setShopOpen(v);
            });
          }} />
          <b>Shop geöffnet</b>
          <span className="muted small">– geschlossen kann niemand einkaufen (z. B. unterwegs)</span>
        </label>
      </section>

      {categories.map((c) => (
        <CategoryPanel key={c.id} category={c} run={run} pending={pending} />
      ))}

      <CustomItemForm categories={categories} />
    </>
  );
}

function CategoryPanel({
  category: c,
  run,
  pending,
}: {
  category: AdminCategory;
  run: (fn: () => Promise<unknown>) => void;
  pending: boolean;
}) {
  const [price, setPrice] = useState("");
  const [enabled, setEnabledOpt] = useOptimistic(c.enabled);
  const enabledCount = c.items.filter((i) => i.enabled).length;

  return (
    <section className={`panel admin-cat${enabled ? "" : " disabled"}`}>
      <div className="admin-cat-head">
        <label className="switch">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => {
              const v = e.target.checked;
              run(async () => {
                setEnabledOpt(v);
                await setCategoryEnabled(c.id, v);
              });
            }}
          />
          <h3 style={{ margin: 0 }}>{c.name}</h3>
        </label>
        <span className="small muted">
          {enabled ? "im Shop sichtbar" : "ausgeblendet"} · {enabledCount}/{c.items.length} Items an
        </span>
        <span className="spacer" />
        <button type="button" className="btn-sm" disabled={pending} onClick={() => run(() => setCategoryItemsEnabled(c.id, true))}>
          Alle an
        </button>
        <button type="button" className="btn-sm btn-ghost" disabled={pending} onClick={() => run(() => setCategoryItemsEnabled(c.id, false))}>
          Alle aus
        </button>
        <span className="row" style={{ gap: 4 }}>
          <input
            type="number"
            min={0}
            placeholder="Preis für alle"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            style={{ width: 120 }}
          />
          <button
            type="button"
            className="btn-sm"
            disabled={pending || price === ""}
            onClick={() => {
              const v = parseInt(price, 10);
              if (!Number.isFinite(v)) return;
              if (!window.confirm(`Alle ${c.items.length} Items in „${c.name}“ auf ${v} $ setzen?`)) return;
              run(() => setCategoryPrice(c.id, v));
              setPrice("");
            }}
          >
            Setzen
          </button>
        </span>
      </div>

      {c.items.length > 0 ? (
        <details style={{ marginTop: 8 }}>
          <summary>Items einzeln bearbeiten ({c.items.length})</summary>
          <table className="admin-items">
            <tbody>
              {c.items.map((i) => (
                <ItemRow key={i.id} item={i} run={run} pending={pending} />
              ))}
            </tbody>
          </table>
        </details>
      ) : (
        <p className="small muted" style={{ marginTop: 6 }}>Keine Items – unten eigene anlegen.</p>
      )}
    </section>
  );
}

function ItemRow({ item: i, run, pending }: { item: AdminItem; run: (fn: () => Promise<unknown>) => void; pending: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [price, setPriceOpt] = useOptimistic(i.price);
  const [enabled, setEnabledOpt] = useOptimistic(i.enabled);
  const value = draft ?? String(price);

  const commit = () => {
    if (draft == null) return;
    const v = parseInt(draft, 10);
    setDraft(null);
    if (Number.isFinite(v) && v >= 0 && v !== price)
      run(async () => {
        setPriceOpt(v);
        await updateShopItem({ itemId: i.id, price: v });
      });
  };

  return (
    <tr className={enabled ? "" : "off"}>
      <td style={{ width: 36 }}>{i.spriteUrl ? <img src={i.spriteUrl} alt="" width={28} height={28} /> : null}</td>
      <td>
        <b>{i.name}</b> {i.custom ? <span className="new-badge">EIGENES</span> : null}
        {i.effect ? <div className="tiny muted">{i.effect}</div> : null}
      </td>
      <td style={{ whiteSpace: "nowrap" }}>
        <input
          type="number"
          min={0}
          value={value}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          aria-label={`Preis ${i.name}`}
        />{" "}
        $
      </td>
      <td>
        <label className="switch">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => {
              const v = e.target.checked;
              run(async () => {
                setEnabledOpt(v);
                await updateShopItem({ itemId: i.id, enabled: v });
              });
            }}
          />
          {enabled ? "im Shop" : "aus"}
        </label>
      </td>
      <td style={{ width: 40 }}>
        {i.custom ? (
          <button
            type="button"
            className="btn-sm btn-danger"
            disabled={pending}
            onClick={() =>
              window.confirm(`„${i.name}“ löschen? Es verschwindet auch aus allen Inventaren.`) && run(() => deleteCustomItem(i.id))
            }
          >
            🗑
          </button>
        ) : null}
      </td>
    </tr>
  );
}

function CustomItemForm({ categories }: { categories: AdminCategory[] }) {
  const [effectKind, setEffectKind] = useState("");
  const [amount, setAmount] = useState(10);
  const effect = effectKind === "heal" ? `heal:${amount}` : effectKind === "cure" ? "cure:ALL" : effectKind === "revive" ? `revive:${amount}` : "";

  return (
    <section className="panel panel-orange" style={{ marginTop: 24 }}>
      <h3>➕ Eigenes Item anlegen</h3>
      <form action={createCustomItem} className="row" style={{ alignItems: "end" }}>
        <input type="hidden" name="effect" value={effect} />
        <label className="stack small muted" style={{ gap: 2 }}>
          Name
          <input name="name" required maxLength={60} placeholder="z. B. Beerensaft" />
        </label>
        <label className="stack small muted" style={{ gap: 2 }}>
          Kategorie
          <select name="categoryId" defaultValue="other">
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="stack small muted" style={{ gap: 2 }}>
          Preis
          <input name="price" type="number" min={0} defaultValue={500} style={{ width: 100 }} />
        </label>
        <label className="stack small muted" style={{ gap: 2 }}>
          Effekt
          <select value={effectKind} onChange={(e) => setEffectKind(e.target.value)}>
            <option value="">kein Effekt</option>
            <option value="heal">heilt KP</option>
            <option value="cure">heilt alle Zustände</option>
            <option value="revive">belebt K.O. (% KP)</option>
          </select>
        </label>
        {effectKind === "heal" || effectKind === "revive" ? (
          <label className="stack small muted" style={{ gap: 2 }}>
            {effectKind === "heal" ? "KP" : "% KP"}
            <input type="number" min={1} value={amount} onChange={(e) => setAmount(Math.max(1, parseInt(e.target.value || "1", 10)))} style={{ width: 70 }} />
          </label>
        ) : null}
        <label className="stack small muted" style={{ gap: 2, flex: 1, minWidth: 200 }}>
          Beschreibung
          <input name="description" maxLength={300} placeholder="optional" />
        </label>
        <button type="submit" className="btn-primary">
          Anlegen
        </button>
      </form>
    </section>
  );
}
