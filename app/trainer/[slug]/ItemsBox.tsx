"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { updateTrainerItemsAndMoney } from "@/app/actions/trainer";

function autoResize(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}

/** Notizen (Freitext) & Pokécoins – beides mit Autosave, getrennt gespeichert. */
export default function ItemsBox({
  trainerSlug,
  initialItems,
  initialMoney,
}: {
  trainerSlug: string;
  initialItems: string;
  initialMoney: number;
}) {
  const [items, setItems] = useState(initialItems ?? "");
  const [moneyDraft, setMoneyDraft] = useState<string | null>(null);
  const money = moneyDraft ?? String(initialMoney ?? 0);

  const [isPending, startTransition] = useTransition();
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    autoResize(taRef.current);
  }, [items]);

  const save = (fields: Record<string, string>) =>
    startTransition(async () => {
      const fd = new FormData();
      fd.set("trainerSlug", trainerSlug);
      for (const [k, v] of Object.entries(fields)) fd.set(k, v);
      await updateTrainerItemsAndMoney(fd);
    });

  const queueNotesSave = (value: string) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => save({ itemsNote: value }), 500);
  };

  const commitMoney = () => {
    if (moneyDraft == null) return;
    const v = parseInt(moneyDraft || "0", 10);
    setMoneyDraft(null);
    if (Number.isFinite(v) && v !== initialMoney) save({ money: String(v) });
  };

  return (
    <section id="items-container" className="panel-blue">
      <div className="row-between">
        <h2 style={{ margin: 0 }}>Notizen</h2>
        <div className="small muted">{isPending ? "Speichert…" : "Autosave"}</div>
      </div>

      <textarea
        ref={taRef}
        value={items}
        onChange={(e) => {
          setItems(e.target.value);
          queueNotesSave(e.target.value);
        }}
        placeholder="Quest-Items, Schlüssel, Sonstiges… (Bälle & Tränke kommen ins Inventar)"
        style={{
          width: "100%",
          resize: "none",
          overflow: "hidden",
          minHeight: 100,
          padding: 10,
          marginTop: 8,
          border: "1px solid rgb(121, 190, 255)",
          fontSize: 14,
          lineHeight: 1.5,
        }}
      />

      <div style={{ marginTop: 12 }}>
        <div className="pixel" style={{ fontSize: 24, marginBottom: 6 }}>
          $ Pokécoins
        </div>
        <input
          type="number"
          value={money}
          onChange={(e) => setMoneyDraft(e.target.value)}
          onBlur={commitMoney}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          style={{ width: 200, padding: 10, border: "1px solid rgb(121, 190, 255)" }}
        />
      </div>
    </section>
  );
}
