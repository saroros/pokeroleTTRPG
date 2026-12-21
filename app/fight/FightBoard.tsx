"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  catchWildPokemon,
  endFight,
  nextTurn,
  removeFightEntry,
  reorderFightEntries,
  resetFight,
  setActiveEntry,
  sortFightByInitiative,
} from "@/app/actions/fight";
import { updateHpCurrent, updatePokemonCondition } from "@/app/actions/pokemon";
import type { RollResult } from "@/app/actions/dice";
import { MoveRollButton } from "@/app/components/RollButtons";
import HpBar from "@/app/components/HpBar";
import { TypeBadge, TypeBadges } from "@/app/components/TypeBadge";
import { CONDITIONS, prettyName } from "@/lib/types";

export type FightRow = {
  entryId: string;
  pokemonId: string;
  name: string;
  species: string;
  level: number;
  trainerName: string;
  trainerSlug: string | null;
  isWild: boolean;
  spriteUrl: string;
  types: string[];
  hpCurrent: number;
  hpMax: number;
  condition: string;
  initDice: number;
  moves: {
    name: string;
    type: string;
    damageClass: string;
    powerDice: number | null;
    accuracyDc: number | null;
    flavorText: string | null;
  }[];
};

const POLL_MS = 4000;

function fd(values: Record<string, string | number>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, String(v));
  return f;
}

export default function FightBoard({
  rows: initialRows,
  round,
  activeEntryId,
  trainers,
}: {
  rows: FightRow[];
  round: number;
  activeEntryId: string;
  trainers: { name: string; slug: string }[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [dragId, setDragId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const busy = useRef(false);

  // Server-Daten übernehmen (nach Aktionen oder Polling)
  useEffect(() => {
    if (!busy.current) setRows(initialRows);
  }, [initialRows]);

  // Live-Update: alle paar Sekunden neu laden, damit alle am Tisch dasselbe sehen
  useEffect(() => {
    const t = setInterval(() => {
      const editing = document.activeElement?.tagName;
      if (document.visibilityState !== "visible" || dragId || busy.current) return;
      if (editing === "INPUT" || editing === "SELECT" || editing === "TEXTAREA") return;
      router.refresh();
    }, POLL_MS);
    return () => clearInterval(t);
  }, [router, dragId]);

  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      busy.current = true;
      try {
        await fn();
      } catch (e) {
        alert(e instanceof Error ? e.message : String(e));
      } finally {
        busy.current = false;
      }
    });

  const onDropOn = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const next = [...rows];
    const from = next.findIndex((r) => r.entryId === dragId);
    const to = next.findIndex((r) => r.entryId === targetId);
    if (from < 0 || to < 0) return;
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setRows(next);
    setDragId(null);
    run(() => reorderFightEntries(next.map((r) => r.entryId)));
  };

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const active = rows.find((r) => r.entryId === activeEntryId);

  return (
    <>
      <div className="panel fight-toolbar">
        <span className="round-counter">Runde {round}</span>
        <button type="button" className="btn-big btn-primary" disabled={pending || rows.length === 0} onClick={() => run(nextTurn)}>
          {activeEntryId ? "Nächster Zug ▶" : "Kampf starten ▶"}
        </button>
        <button type="button" disabled={pending || rows.length < 2} onClick={() => run(sortFightByInitiative)}>
          ⇅ Nach Init sortieren
        </button>
        <span className="spacer" />
        <button
          type="button"
          className="btn-ghost"
          disabled={pending}
          onClick={() => window.confirm("Runde auf 1 setzen und Log leeren?") && run(resetFight)}
        >
          ↺ Reset
        </button>
        <button
          type="button"
          className="btn-danger"
          disabled={pending}
          onClick={() =>
            window.confirm("Kampf beenden? Alle Teilnehmer werden entfernt, wilde Pokémon gelöscht.") && run(endFight)
          }
        >
          Kampf beenden
        </button>
      </div>

      {active ? (
        <p style={{ marginTop: 10 }}>
          <span className="turn-marker">▶ Am Zug:</span> <b>{active.name}</b>{" "}
          <span className="muted">({active.trainerName})</span>
        </p>
      ) : null}

      <div className="fight-list">
        {rows.length === 0 ? (
          <div className="panel muted">
            Noch niemand im Kampf. Füge auf einer Trainerseite Pokémon hinzu („⚔️ Kampf“ oder „Team in den
            Kampf“) oder rechts ein wildes Pokémon.
          </div>
        ) : null}

        {rows.map((r) => (
          <FightRowView
            key={r.entryId}
            row={r}
            rows={rows}
            trainers={trainers}
            isActive={r.entryId === activeEntryId}
            isOpen={expanded.has(r.entryId)}
            isDragging={dragId === r.entryId}
            pending={pending}
            onToggle={() => toggle(r.entryId)}
            onDragStart={() => setDragId(r.entryId)}
            onDragEnd={() => setDragId(null)}
            onDrop={() => onDropOn(r.entryId)}
            run={run}
            setRows={setRows}
          />
        ))}
      </div>
      <p className="hint">Reihenfolge per Drag &amp; Drop am ☰ ändern. Die Seite aktualisiert sich automatisch.</p>
    </>
  );
}

function FightRowView({
  row: r,
  rows,
  trainers,
  isActive,
  isOpen,
  isDragging,
  pending,
  onToggle,
  onDragStart,
  onDragEnd,
  onDrop,
  run,
  setRows,
}: {
  row: FightRow;
  rows: FightRow[];
  trainers: { name: string; slug: string }[];
  isActive: boolean;
  isOpen: boolean;
  isDragging: boolean;
  pending: boolean;
  onToggle: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDrop: () => void;
  run: (fn: () => Promise<unknown>) => void;
  setRows: React.Dispatch<React.SetStateAction<FightRow[]>>;
}) {
  const [amount, setAmount] = useState(5);
  const [target, setTarget] = useState("");
  const [lastHit, setLastHit] = useState<RollResult | null>(null);
  const [catchSlug, setCatchSlug] = useState(trainers[0]?.slug ?? "");
  const fainted = r.condition === "FNT" || r.hpCurrent <= 0;

  // Standard-Ziel: erstes Pokémon der Gegenseite
  const others = rows.filter((o) => o.entryId !== r.entryId);
  const defaultTarget = others.find((o) => o.isWild !== r.isWild)?.pokemonId ?? "";
  const targetId = target || defaultTarget;

  const changeHp = (pokemonId: string, delta: number) => {
    setRows((prev) =>
      prev.map((x) =>
        x.pokemonId === pokemonId
          ? { ...x, hpCurrent: Math.max(0, Math.min(x.hpMax, x.hpCurrent + delta)) }
          : x
      )
    );
    run(() => updateHpCurrent(fd({ pokemonId, delta })));
  };

  return (
    <div
      className={[
        "fight-row",
        r.isWild ? "enemy" : "player",
        isActive ? "active" : "",
        fainted ? "fainted" : "",
        isDragging ? "dragging" : "",
      ].join(" ")}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
    >
      <div className="fight-row-main">
        <span
          className="handle"
          draggable
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          title="Ziehen zum Umsortieren"
        >
          ☰
        </span>

        {r.spriteUrl ? (
          <img src={r.spriteUrl} alt={r.species} width={56} height={56} style={{ imageRendering: "pixelated" }} />
        ) : (
          <div style={{ width: 56, height: 56 }} />
        )}

        <div className="who">
          <div className="pixel">
            {isActive ? "▶ " : ""}
            {r.name}
          </div>
          <div className="row tiny muted" style={{ gap: 6 }}>
            <span>
              {r.name !== r.species ? `${r.species} · ` : ""}Lv {r.level} · {r.trainerName}
            </span>
            <TypeBadges types={r.types} />
          </div>
        </div>

        <div className="hp-block">
          <div className="row-between" style={{ gap: 4 }}>
            <span className="hp-text">
              {r.hpCurrent}/{r.hpMax}
            </span>
            <select
              value={r.condition}
              onChange={(e) => {
                const condition = e.target.value;
                setRows((prev) => prev.map((x) => (x.entryId === r.entryId ? { ...x, condition } : x)));
                run(() => updatePokemonCondition(fd({ pokemonId: r.pokemonId, condition })));
              }}
              style={{ padding: "2px 4px", fontSize: 12 }}
              aria-label="Zustand"
            >
              {CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <HpBar current={r.hpCurrent} max={r.hpMax} />
          <div className="row" style={{ gap: 4 }}>
            <button type="button" className="btn-sm btn-danger" onClick={() => changeHp(r.pokemonId, -amount)} title="Schaden">
              −
            </button>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(Math.max(1, parseInt(e.target.value || "1", 10)))}
              style={{ width: 52, padding: "2px 4px" }}
              aria-label="Betrag"
            />
            <button type="button" className="btn-sm btn-primary" onClick={() => changeHp(r.pokemonId, amount)} title="Heilen">
              +
            </button>
          </div>
        </div>

        <div className="init" title="Init-Würfel">
          <span className="pixel">{r.initDice}</span>
          <span className="tiny muted">Init</span>
        </div>

        <div className="stack" style={{ gap: 4 }}>
          <button type="button" className="btn-sm" onClick={onToggle}>
            {isOpen ? "▲ Zu" : "▼ Attacken"}
          </button>
          <div className="row" style={{ gap: 4 }}>
            {!isActive ? (
              <button type="button" className="btn-sm btn-ghost" title="Diesen Zug aktiv setzen" onClick={() => run(() => setActiveEntry(r.entryId))}>
                ▶
              </button>
            ) : null}
            <button
              type="button"
              className="btn-sm btn-danger"
              title={r.isWild ? "Wildes Pokémon entfernen (löscht es)" : "Aus dem Kampf nehmen"}
              disabled={pending}
              onClick={() => {
                if (r.isWild && !window.confirm(`${r.name} entfernen? Wilde Pokémon werden gelöscht.`)) return;
                setRows((prev) => prev.filter((x) => x.entryId !== r.entryId));
                run(() => removeFightEntry(fd({ entryId: r.entryId })));
              }}
            >
              ✕
            </button>
          </div>
        </div>
      </div>

      {isOpen ? (
        <div className="fight-row-details">
          <div className="row small">
            <span className="muted">Ziel:</span>
            <select value={targetId} onChange={(e) => setTarget(e.target.value)} style={{ fontSize: 13 }}>
              <option value="">— kein Ziel —</option>
              {others.map((o) => (
                <option key={o.pokemonId} value={o.pokemonId}>
                  {o.name} ({o.trainerName})
                </option>
              ))}
            </select>
          </div>

          <table className="data-table">
            <tbody>
              {r.moves.length === 0 ? (
                <tr>
                  <td className="muted">Keine Attacken.</td>
                </tr>
              ) : null}
              {r.moves.map((m, i) => (
                <tr key={`${m.name}-${i}`}>
                  <td title={m.flavorText ?? ""}>
                    <b>{prettyName(m.name)}</b>
                  </td>
                  <td>
                    <TypeBadge type={m.type} />
                  </td>
                  <td>{m.powerDice ? `${m.powerDice}d6` : m.damageClass === "status" ? "Status" : "–"}</td>
                  <td>{m.accuracyDc == null ? "trifft immer" : `DC ${m.accuracyDc}`}</td>
                  <td style={{ textAlign: "right" }}>
                    <MoveRollButton
                      pokemonId={r.pokemonId}
                      moveIndex={i}
                      targetPokemonId={targetId}
                      label="🎲 Würfeln"
                      onResult={setLastHit}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {lastHit?.hit && lastHit.finalDamage != null && lastHit.targetPokemonId ? (
            <div className="row small">
              <span>
                Letzter Wurf: <b>{lastHit.finalDamage}</b> Schaden auf {lastHit.targetName}
              </span>
              <button
                type="button"
                className="btn-sm btn-danger"
                onClick={() => {
                  changeHp(lastHit.targetPokemonId!, -lastHit.finalDamage!);
                  setLastHit(null);
                }}
              >
                Schaden anwenden
              </button>
              <button type="button" className="btn-sm btn-ghost" onClick={() => setLastHit(null)}>
                Ignorieren
              </button>
            </div>
          ) : null}

          {r.isWild && trainers.length > 0 ? (
            <div className="row small">
              <span className="muted">Gefangen von:</span>
              <select value={catchSlug} onChange={(e) => setCatchSlug(e.target.value)} style={{ fontSize: 13 }}>
                {trainers.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn-sm btn-primary"
                disabled={pending || !catchSlug}
                onClick={() => {
                  setRows((prev) => prev.filter((x) => x.entryId !== r.entryId));
                  run(() => catchWildPokemon(fd({ pokemonId: r.pokemonId, trainerSlug: catchSlug })));
                }}
              >
                🔴 Fangen
              </button>
            </div>
          ) : null}

          {r.trainerSlug ? (
            <a href={`/trainer/${r.trainerSlug}`} className="tiny muted">
              → Trainerseite von {r.trainerName}
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
