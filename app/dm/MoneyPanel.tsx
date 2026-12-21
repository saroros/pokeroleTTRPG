"use client";

import { useState, useTransition } from "react";
import { giveMoney } from "@/app/actions/trainer";

type T = { slug: string; name: string; money: number; dmOnly: boolean };

/** Belohnungen verteilen: Betrag an alle oder einzelne Trainer (negativ = abziehen). */
export default function MoneyPanel({ trainers }: { trainers: T[] }) {
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(trainers.filter((t) => !t.dmOnly).map((t) => t.slug)),
  );
  const [amount, setAmount] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const toggle = (slug: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  const players = trainers.filter((t) => !t.dmOnly);
  const allPlayers = players.length > 0 && players.every((t) => selected.has(t.slug));

  const send = (value: number) => {
    if (!value || selected.size === 0) return;
    start(async () => {
      try {
        const res = await giveMoney({ trainerSlugs: [...selected], amount: value });
        setMsg({
          ok: true,
          text: `${value > 0 ? "+" : "−"}${Math.abs(value)} $ → ${res.map((t) => `${t.name} (${t.money} $)`).join(", ")}`,
        });
        setAmount("");
      } catch (e) {
        setMsg({ ok: false, text: e instanceof Error ? e.message : String(e) });
      }
    });
  };

  return (
    <section className="panel panel-green money-panel">
      <h3>💰 Geld verteilen</h3>
      <div className="money-trainers">
        <label className="row small" style={{ gap: 4 }}>
          <input
            type="checkbox"
            checked={allPlayers}
            onChange={() =>
              setSelected((prev) => {
                const next = new Set(prev);
                for (const t of players) {
                  if (allPlayers) next.delete(t.slug);
                  else next.add(t.slug);
                }
                return next;
              })
            }
          />
          <b>Alle Spieler</b>
        </label>
        {trainers.map((t) => (
          <label key={t.slug} className="row small" style={{ gap: 4 }}>
            <input type="checkbox" checked={selected.has(t.slug)} onChange={() => toggle(t.slug)} />
            {t.dmOnly ? "🔒 " : ""}
            {t.name} <span className="muted">({t.money} $)</span>
          </label>
        ))}
      </div>

      <div className="row" style={{ gap: 4, marginTop: 8 }}>
        {[100, 500, 1000].map((v) => (
          <button
            key={v}
            type="button"
            className="btn-sm"
            disabled={pending || selected.size === 0}
            onClick={() => send(v)}
          >
            +{v}
          </button>
        ))}
      </div>
      <form
        className="row"
        style={{ gap: 4, marginTop: 6 }}
        onSubmit={(e) => {
          e.preventDefault();
          send(parseInt(amount, 10));
        }}
      >
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Betrag, z. B. 250"
          title="Negativ zum Abziehen, z. B. −50"
          style={{ width: 170 }}
          aria-label="Betrag"
        />
        <button
          type="submit"
          className="btn-primary"
          disabled={pending || selected.size === 0 || !parseInt(amount, 10)}
        >
          Verteilen
        </button>
      </form>
      <p className="tiny muted" style={{ marginTop: 4 }}>
        {selected.size} Trainer gewählt · jeder bekommt den vollen Betrag · negativ = abziehen
      </p>
      {msg ? <div className={`inv-msg ${msg.ok ? "ok" : "err"}`}>{msg.text}</div> : null}
    </section>
  );
}
