"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { addInventoryItem, changeInventoryQuantity, equipItem, applyItemToPokemon } from "@/app/actions/shop";
import { effectLabel, isUsable, parseEffect } from "@/lib/shop";
import { prettyName } from "@/lib/types";

export type InvRow = {
  id: string;
  quantity: number;
  item: {
    id: string;
    name: string;
    spriteUrl: string;
    effect: string;
    description: string;
    categoryName: string;
  };
};
export type InvMon = {
  id: string;
  name: string;
  moves: string[];
  status: string;
  tmMoves: string[];
};
export type CatalogOption = { id: string; name: string; categoryName: string };

export default function Inventory({
  trainerSlug,
  inventory,
  pokemons,
  catalog,
}: {
  trainerSlug: string;
  inventory: InvRow[];
  pokemons: InvMon[];
  catalog: CatalogOption[];
}) {
  const groups = new Map<string, InvRow[]>();
  for (const row of inventory) {
    const list = groups.get(row.item.categoryName) ?? [];
    list.push(row);
    groups.set(row.item.categoryName, list);
  }
  const catalogGroups = new Map<string, CatalogOption[]>();
  for (const c of catalog) catalogGroups.set(c.categoryName, [...(catalogGroups.get(c.categoryName) ?? []), c]);

  const [open, setOpen] = useState(false);
  const total = inventory.reduce((n, r) => n + r.quantity, 0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} title="Inventar öffnen">
        🎒 Inventar{total ? ` (${total})` : ""}
      </button>

      <div className={`drawer-overlay${open ? " open" : ""}`} onClick={() => setOpen(false)} />

      <aside className={`drawer inventory${open ? " open" : ""}`} aria-hidden={!open} inert={!open}>
        <div className="drawer-head">
          <div className="pixel" style={{ fontSize: 30 }}>
            🎒 Inventar
          </div>
          <div className="row">
            <Link href={`/shop?trainer=${trainerSlug}`}>
              <button type="button" className="btn-primary">
                🛒 Zum Shop
              </button>
            </Link>
            <button type="button" onClick={() => setOpen(false)}>
              Schliessen
            </button>
          </div>
        </div>

        <div className="drawer-body">

      {inventory.length === 0 ? (
        <p className="muted small" style={{ marginTop: 8 }}>
          Noch keine Items.
        </p>
      ) : null}

      {[...groups.entries()].map(([cat, rows]) => (
        <div key={cat} className="inv-group">
          <div className="inv-group-title">{cat}</div>
          {rows.map((row) => (
            <InventoryRowView key={row.id} row={row} pokemons={pokemons} />
          ))}
        </div>
      ))}

      <form action={addInventoryItem} className="row inv-add">
        <input type="hidden" name="trainerSlug" value={trainerSlug} />
        <span className="small muted">Gefunden / erhalten:</span>
        <select name="itemId" required defaultValue="" style={{ maxWidth: 240 }}>
          <option value="" disabled>
            Item wählen…
          </option>
          {[...catalogGroups.entries()].map(([cat, items]) => (
            <optgroup key={cat} label={cat}>
              {items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <input name="quantity" type="number" min={1} max={99} defaultValue={1} style={{ width: 56 }} />
        <button type="submit" className="btn-sm">
          + Hinzufügen
        </button>
      </form>
        </div>
      </aside>
    </>
  );
}

function InventoryRowView({ row, pokemons }: { row: InvRow; pokemons: InvMon[] }) {
  const tmMove = (() => {
    const e = parseEffect(row.item.effect);
    return e.kind === "tm" ? e.move : null;
  })();
  const canLearn = (p: InvMon) => !tmMove || p.tmMoves.includes(tmMove);
  const [monId, setMonId] = useState((pokemons.find(canLearn) ?? pokemons[0])?.id ?? "");
  const [replaceIndex, setReplaceIndex] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const usable = isUsable(row.item.effect);
  const effect = parseEffect(row.item.effect);
  const mon = pokemons.find((p) => p.id === monId);
  const needsReplace = effect.kind === "tm" && (mon?.moves.length ?? 0) >= 4;
  const label = effectLabel(row.item.effect);

  const run = (fn: () => Promise<void>) =>
    start(async () => {
      try {
        await fn();
      } catch (e) {
        setMsg({ ok: false, text: e instanceof Error ? e.message : String(e) });
      }
    });

  return (
    <div className="inv-row">
      <div className="inv-item" title={row.item.description}>
        {row.item.spriteUrl ? (
          <img src={row.item.spriteUrl} alt="" width={30} height={30} />
        ) : (
          <span className="inv-noimg">◆</span>
        )}
        <div>
          <b>{row.item.name}</b> <span className="inv-qty pixel">×{row.quantity}</span>
          {label ? (
            <div className="tiny muted">
              {label}
              {tmMove
                ? ` · wiederverwendbar` +
                  (pokemons.length ? ` · ${pokemons.filter(canLearn).length}/${pokemons.length} können sie lernen` : "")
                : ""}
            </div>
          ) : null}
        </div>
      </div>

      <div className="row" style={{ gap: 4 }}>
        <button
          type="button"
          className="btn-sm"
          disabled={pending}
          onClick={() => run(() => changeInventoryQuantity(row.id, 1))}
          title="+1"
        >
          +
        </button>
        <button
          type="button"
          className="btn-sm btn-danger"
          disabled={pending}
          onClick={() => run(() => changeInventoryQuantity(row.id, -1))}
          title="1 Stück verbraucht / wegwerfen"
        >
          🗑
        </button>
      </div>

      {pokemons.length > 0 ? (
        <div className="row" style={{ gap: 4 }}>
          <select
            value={monId}
            onChange={(e) => setMonId(e.target.value)}
            style={{ fontSize: 12, maxWidth: 150 }}
            aria-label="Pokémon"
          >
            {pokemons.map((p) => (
              <option key={p.id} value={p.id}>
                {p.status === "ACTIVE" ? "⭐ " : ""}
                {p.name}
                {tmMove && !canLearn(p) ? " – kann es nicht lernen" : ""}
              </option>
            ))}
          </select>
          {needsReplace && mon ? (
            <select
              value={replaceIndex}
              onChange={(e) => setReplaceIndex(parseInt(e.target.value, 10))}
              style={{ fontSize: 12, maxWidth: 140 }}
              aria-label="Attacke ersetzen"
            >
              {mon.moves.map((m, i) => (
                <option key={m} value={i}>
                  ersetzt {prettyName(m)}
                </option>
              ))}
            </select>
          ) : null}
          {usable ? (
            <button
              type="button"
              className="btn-sm btn-primary"
              disabled={pending || !monId || (!!tmMove && !!mon && !canLearn(mon))}
              title={tmMove && mon && !canLearn(mon) ? `${mon.name} kann diese TM nicht lernen` : undefined}
              onClick={() =>
                run(async () => {
                  const r = await applyItemToPokemon({
                    inventoryId: row.id,
                    pokemonId: monId,
                    replaceIndex: needsReplace ? replaceIndex : undefined,
                  });
                  setMsg(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error });
                })
              }
            >
              {effect.kind === "tm" ? "Beibringen" : "Anwenden"}
            </button>
          ) : null}
          {effect.kind !== "tm" ? (
            <button
              type="button"
              className="btn-sm"
              disabled={pending || !monId}
              title="Als getragenes Item geben"
              onClick={() =>
                run(async () => {
                  await equipItem({ inventoryId: row.id, pokemonId: monId });
                  setMsg({
                    ok: true,
                    text: `${mon?.name} trägt jetzt ${row.item.name}`,
                  });
                })
              }
            >
              Tragen
            </button>
          ) : null}
        </div>
      ) : null}

      {msg ? (
        <div className={`inv-msg ${msg.ok ? "ok" : "err"}`} onClick={() => setMsg(null)}>
          {msg.text}
        </div>
      ) : null}
    </div>
  );
}
