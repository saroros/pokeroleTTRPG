"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  endFight,
  nextTurn,
  removeFightEntry,
  reorderFightEntries,
  resetFight,
  changeFightStage,
  setBattleEnv,
  setActiveEntry,
  sortFightByInitiative,
} from "@/app/actions/fight";
import { updateHpCurrent, updatePokemonCondition } from "@/app/actions/pokemon";
import { megaEvolvePokemon } from "@/app/actions/shop";
import HpBar from "@/app/components/HpBar";
import PowerCell from "@/app/components/PowerCell";
import DefenseRoll from "@/app/components/DefenseRoll";
import { TypeBadge, TypeBadges } from "@/app/components/TypeBadge";
import { CONDITIONS, prettyName } from "@/lib/types";
import { conditionRule, effectiveInit, effectivePowerDice } from "@/lib/conditions";
import {
  formatStage,
  MAX_STAGE,
  STAGE_KEYS,
  STAGE_LABEL,
  terrainRule,
  TERRAINS,
  weatherRule,
  WEATHERS,
  type BattleEnv,
  type StageKey,
  type Stages,
} from "@/lib/battle-env";

export type FightRow = {
  entryId: string;
  pokemonId: string;
  name: string;
  species: string;
  level: number;
  trainerName: string;
  trainerColor: string;
  trainerSlug: string | null;
  isWild: boolean;
  /** Wild oder Trainer der Spielleitung → rote Markierung */
  isEnemy: boolean;
  spriteUrl: string;
  types: string[];
  hpCurrent: number;
  hpMax: number;
  condition: string;
  conditionTurns: number;
  heldItemName: string;
  heldItemSprite: string;
  heldItemSlug: string | null;
  heldEffect: string;
  defBonus: string;
  stages: Stages;
  isMega: boolean;
  canMega: boolean;
  initDice: number;
  defDice: number;
  spDefDice: number;
  moves: {
    name: string;
    type: string;
    damageClass: string;
    powerDice: number | null;
    accuracyDc: number | null;
    flavorText: string | null;
  }[];
};

const CLASS_ICON: Record<string, string> = { physical: "⚔️", special: "✨", status: "🌀" };

type Run = (fn: () => Promise<unknown>) => void;
type SetRows = React.Dispatch<React.SetStateAction<FightRow[]>>;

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
  turnNote,
  weather,
  terrain,
}: {
  rows: FightRow[];
  round: number;
  activeEntryId: string;
  turnNote: string;
  weather: string;
  terrain: string;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [dragId, setDragId] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const busy = useRef(false);
  const latest = useRef(initialRows);

  // Server-Daten übernehmen (nach Aktionen oder Polling)
  useEffect(() => {
    latest.current = initialRows;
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

  const run: Run = (fn) =>
    start(async () => {
      busy.current = true;
      try {
        await fn();
      } catch (e) {
        alert(e instanceof Error ? e.message : String(e));
      } finally {
        busy.current = false;
        // Stand vom Server übernehmen (z. B. neue Reihenfolge nach Paralyse)
        setRows(latest.current);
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

  /** Umsortieren per Knopf (Drag & Drop geht auf Touchscreens nicht) */
  const moveBy = (entryId: string, delta: -1 | 1) => {
    const from = rows.findIndex((r) => r.entryId === entryId);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= rows.length) return;
    const next = [...rows];
    [next[from], next[to]] = [next[to], next[from]];
    setRows(next);
    run(() => reorderFightEntries(next.map((r) => r.entryId)));
  };

  const active = rows.find((r) => r.entryId === activeEntryId);

  // Wetter & Feld: lokale Auswahl sofort zeigen, bis der Server bestätigt
  const [envDraft, setEnvDraft] = useState<{ weather?: string; terrain?: string } | null>(null);
  const env: BattleEnv = { weather: envDraft?.weather ?? weather, terrain: envDraft?.terrain ?? terrain };
  const changeEnv = (patch: { weather?: string; terrain?: string }) => {
    setEnvDraft((d) => ({ ...d, ...patch }));
    run(async () => {
      await setBattleEnv(patch);
      setEnvDraft(null);
    });
  };

  return (
    <>
      <div className="panel fight-toolbar">
        <span className="round-counter">Runde {round}</span>
        <button
          type="button"
          className="btn-big btn-primary"
          disabled={pending || rows.length === 0}
          onClick={() => run(nextTurn)}
        >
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
          onClick={() => window.confirm("Runde wieder auf 1 setzen?") && run(resetFight)}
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

      <BattleEnvBar env={env} onChange={changeEnv} pending={pending} />

      {active || turnNote ? (
        <div style={{ marginTop: 10 }}>
          {active ? (
            <p>
              <span className="turn-marker">▶ Am Zug:</span> <b>{active.name}</b>{" "}
              <span className="trainer-tag" style={{ background: active.trainerColor }}>
                {active.trainerName}
              </span>
            </p>
          ) : null}
          {turnNote ? (
            <div className="turn-note">
              {turnNote.split("\n").map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="fight-list">
        {rows.length === 0 ? (
          <div className="panel muted">
            Noch niemand im Kampf. Füge auf einer Trainerseite Pokémon hinzu („⚔️ Kampf“ oder „Team in den Kampf“) oder
            rechts ein wildes Pokémon.
          </div>
        ) : null}

        {rows.map((r, idx) => (
          <FightRowView
            key={r.entryId}
            row={r}
            isActive={r.entryId === activeEntryId}
            isDragging={dragId === r.entryId}
            pending={pending}
            onDragStart={() => setDragId(r.entryId)}
            onDragEnd={() => setDragId(null)}
            onDrop={() => onDropOn(r.entryId)}
            onMove={(delta) => moveBy(r.entryId, delta)}
            isFirst={idx === 0}
            isLast={idx === rows.length - 1}
            run={run}
            setRows={setRows}
            env={env}
          />
        ))}
      </div>
      <p className="hint">
        Reihenfolge <span className="desktop-only">per Drag &amp; Drop am ☰</span>
        <span className="mobile-only">mit ↑ ↓</span> ändern. KP eintippen und Enter drücken, oder −/+ verwenden. Die Seite
        aktualisiert sich automatisch.
      </p>
    </>
  );
}

/** KP-Feld: Wert direkt eintippen (Enter / Feld verlassen) oder mit −/+ um 1 ändern. */
function HpInput({ row: r, run, setRows }: { row: FightRow; run: Run; setRows: SetRows }) {
  // draft = gerade getippter Wert; sonst wird immer der aktuelle Serverwert angezeigt
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? String(r.hpCurrent);

  const setLocal = (hp: number) =>
    setRows((prev) => prev.map((x) => (x.pokemonId === r.pokemonId ? { ...x, hpCurrent: hp } : x)));

  const commit = () => {
    const n = parseInt(value, 10);
    setDraft(null);
    if (!Number.isFinite(n)) return;
    const hp = Math.max(0, Math.min(r.hpMax, n));
    if (hp === r.hpCurrent) return;
    setLocal(hp);
    run(() => updateHpCurrent(fd({ pokemonId: r.pokemonId, hpCurrent: hp })));
  };

  const step = (delta: number) => {
    const hp = Math.max(0, Math.min(r.hpMax, r.hpCurrent + delta));
    if (hp === r.hpCurrent) return;
    setLocal(hp);
    run(() => updateHpCurrent(fd({ pokemonId: r.pokemonId, delta })));
  };

  return (
    <div className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
      <button type="button" className="btn-sm btn-danger" onClick={() => step(-1)} title="1 KP abziehen">
        −
      </button>
      <input
        type="number"
        min={0}
        max={r.hpMax}
        value={value}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => {
          setDraft(String(r.hpCurrent));
          e.currentTarget.select();
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setDraft(String(r.hpCurrent));
            e.currentTarget.blur();
          }
        }}
        className="hp-input"
        aria-label={`KP von ${r.name}`}
      />
      <span className="hp-text">/ {r.hpMax}</span>
      <button type="button" className="btn-sm btn-primary" onClick={() => step(1)} title="1 KP heilen">
        +
      </button>
    </div>
  );
}

function FightRowView({
  row: r,
  isActive,
  isDragging,
  pending,
  onDragStart,
  onDragEnd,
  onDrop,
  onMove,
  isFirst,
  isLast,
  run,
  setRows,
  env,
}: {
  onMove: (delta: -1 | 1) => void;
  isFirst: boolean;
  isLast: boolean;
  env: BattleEnv;
  row: FightRow;
  isActive: boolean;
  isDragging: boolean;
  pending: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDrop: () => void;
  run: Run;
  setRows: SetRows;
}) {
  const [open, setOpen] = useState(false);
  const fainted = r.condition === "FNT" || r.hpCurrent <= 0;
  const rule = conditionRule(r.condition);
  const init = effectiveInit(r.initDice, r.condition, r.heldItemSlug, r.stages.speed ?? 0);
  const defDice = Math.max(0, r.defDice + (r.stages.defense ?? 0));
  const spDefDice = Math.max(0, r.spDefDice + (r.stages["special-defense"] ?? 0));
  const activeStages = STAGE_KEYS.filter((k) => r.stages[k]);

  return (
    <div
      className={[
        "fight-row",
        r.isEnemy ? "enemy" : "player",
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
          <div className="trainer-tag" style={{ background: r.trainerColor }}>
            {r.trainerSlug ? <a href={`/trainer/${r.trainerSlug}`}>{r.trainerName}</a> : r.trainerName}
          </div>
          <div className="pixel">
            {isActive ? "▶ " : ""}
            {r.isMega ? <span className="mega-badge">MEGA</span> : null}
            {r.name}
          </div>
          <div className="row tiny muted" style={{ gap: 6 }}>
            <span>
              {r.name !== r.species ? `${r.species} · ` : ""}Lv {r.level}
            </span>
            <TypeBadges types={r.types} />
          </div>
          {activeStages.length ? (
            <div className="row" style={{ gap: 4, marginTop: 3 }}>
              {activeStages.map((k) => (
                <span key={k} className={`stage-badge ${r.stages[k]! > 0 ? "up" : "down"}`}>
                  {STAGE_LABEL[k]} {formatStage(r.stages[k]!)}
                </span>
              ))}
            </div>
          ) : null}
          {r.heldItemName || r.canMega ? (
            <div className="row tiny" style={{ gap: 6, marginTop: 3 }}>
              {r.heldItemName ? (
                <span className="row muted" style={{ gap: 3 }} title={r.heldEffect || undefined}>
                  {r.heldItemSprite ? <img src={r.heldItemSprite} alt="" width={20} height={20} /> : "🎒"}
                  {r.heldItemName}
                </span>
              ) : null}
              {r.heldEffect ? (
                <span className="item-effect" style={{ marginTop: 0 }}>
                  {r.heldEffect}
                </span>
              ) : null}
              {r.canMega ? (
                <button
                  type="button"
                  className="btn-sm btn-primary"
                  onClick={() =>
                    window.confirm(`${r.name} mega-entwickeln?`) && run(() => megaEvolvePokemon(r.pokemonId))
                  }
                >
                  💎 Mega
                </button>
              ) : null}
            </div>
          ) : null}
          {rule ? (
            <div className="status-hint">
              {rule.icon} {rule.hint}
              {r.conditionTurns > 0 ? ` · seit ${r.conditionTurns} ${r.conditionTurns > 1 ? "Zügen" : "Zug"}` : ""}
            </div>
          ) : null}
        </div>

        <div className="hp-block">
          <div className="row-between" style={{ gap: 6, flexWrap: "nowrap" }}>
            <HpInput row={r} run={run} setRows={setRows} />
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
        </div>

        <div className="fight-defense">
          <DefenseRoll defDice={defDice} spDefDice={spDefDice} />
          {r.defBonus ? <div className="tiny item-bonus">inkl. {r.defBonus}</div> : null}
        </div>

        <div
          className="init"
          title={init !== r.initDice ? `Init ${r.initDice}, durch Status/Item/Stufe ${init}` : "Init-Würfel"}
        >
          <span className="pixel">
            {init !== r.initDice ? <s className="muted">{r.initDice}</s> : null} {init}
          </span>
          <span className="tiny muted">Init</span>
        </div>

        <div className="fight-actions">
          <div className="row" style={{ gap: 4 }}>
            <button type="button" className="btn-sm" onClick={() => setOpen((o) => !o)}>
              {open ? "▲ Details" : "▼ Details"}
            </button>
            {!isActive ? (
              <button
                type="button"
                className="btn-sm btn-ghost"
                title="Diesen Zug aktiv setzen"
                onClick={() => run(() => setActiveEntry(r.entryId))}
              >
                ▶
              </button>
            ) : null}
            <button
              type="button"
              className="btn-sm btn-ghost mobile-only"
              disabled={pending || isFirst}
              onClick={() => onMove(-1)}
              aria-label={`${r.name} nach oben`}
            >
              ↑
            </button>
            <button
              type="button"
              className="btn-sm btn-ghost mobile-only"
              disabled={pending || isLast}
              onClick={() => onMove(1)}
              aria-label={`${r.name} nach unten`}
            >
              ↓
            </button>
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

      {open ? (
        <div className="fight-row-details">
          <StageEditor row={r} run={run} setRows={setRows} />
          <table className="data-table">
            <thead>
              <tr>
                <th>Attacke</th>
                <th>Typ</th>
                <th></th>
                <th>Power</th>
                <th>Acc</th>
                <th className="desktop-only">Effekt</th>
              </tr>
            </thead>
            <tbody>
              {r.moves.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted">
                    Keine Attacken.
                  </td>
                </tr>
              ) : null}
              {r.moves.map((m, i) => (
                <tr key={`${m.name}-${i}`}>
                  <td>
                    <b>{prettyName(m.name)}</b>
                    {m.flavorText ? <div className="tiny muted mobile-only">{m.flavorText}</div> : null}
                  </td>
                  <td>
                    <TypeBadge type={m.type} />
                  </td>
                  <td title={m.damageClass}>{CLASS_ICON[m.damageClass] ?? "?"}</td>
                  <td>
                    <PowerCell
                      powerDice={m.powerDice}
                      effective={effectivePowerDice(m, r.condition, r.heldItemSlug, { env, stages: r.stages })}
                    />
                  </td>
                  <td>{m.accuracyDc == null ? "–" : `DC ${m.accuracyDc}`}</td>
                  <td className="tiny muted desktop-only">{m.flavorText ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

/** Wetter & Feld: Auswahl für die Spielleitung, Effekte für alle sichtbar. */
function BattleEnvBar({
  env,
  onChange,
  pending,
}: {
  env: BattleEnv;
  onChange: (patch: { weather?: string; terrain?: string }) => void;
  pending: boolean;
}) {
  const w = weatherRule(env.weather);
  const t = terrainRule(env.terrain);
  return (
    <div className="panel env-bar">
      <div className="row" style={{ gap: 10 }}>
        <label className="row small" style={{ gap: 4 }}>
          Wetter
          <select
            value={env.weather ?? "NONE"}
            disabled={pending}
            onChange={(e) => onChange({ weather: e.target.value })}
            aria-label="Wetter"
          >
            {Object.entries(WEATHERS).map(([id, r]) => (
              <option key={id} value={id}>
                {r.icon} {r.label}
              </option>
            ))}
          </select>
        </label>
        <label className="row small" style={{ gap: 4 }}>
          Feld
          <select
            value={env.terrain ?? "NONE"}
            disabled={pending}
            onChange={(e) => onChange({ terrain: e.target.value })}
            aria-label="Feld"
          >
            {Object.entries(TERRAINS).map(([id, r]) => (
              <option key={id} value={id}>
                {r.icon} {r.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {w.summary || t.summary ? (
        <div className="env-effects">
          {w.summary ? (
            <div>
              {w.icon} <b>{w.label}:</b> {w.summary}
            </div>
          ) : null}
          {t.summary ? (
            <div>
              {t.icon} <b>{t.label}:</b> {t.summary}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Statuswert-Stufen (z. B. nach Schwerttanz): ±1 Würfel pro Stufe, max. ±3. */
function StageEditor({ row: r, run, setRows }: { row: FightRow; run: Run; setRows: SetRows }) {
  const change = (stat: StageKey, delta: number) => {
    const v = Math.max(-MAX_STAGE, Math.min(MAX_STAGE, (r.stages[stat] ?? 0) + delta));
    if (v === (r.stages[stat] ?? 0)) return;
    setRows((prev) => prev.map((x) => (x.entryId === r.entryId ? { ...x, stages: { ...x.stages, [stat]: v } } : x)));
    run(() => changeFightStage({ entryId: r.entryId, stat, delta }));
  };
  const reset = () => {
    setRows((prev) => prev.map((x) => (x.entryId === r.entryId ? { ...x, stages: {} } : x)));
    run(() => changeFightStage({ entryId: r.entryId, reset: true }));
  };
  const any = STAGE_KEYS.some((k) => r.stages[k]);
  return (
    <div className="stage-editor">
      <span className="small muted">Stufen</span>
      {STAGE_KEYS.map((k) => {
        const v = r.stages[k] ?? 0;
        return (
          <span key={k} className="stage-cell">
            <span className="small">{STAGE_LABEL[k]}</span>
            <button
              type="button"
              className="btn-sm"
              onClick={() => change(k, -1)}
              disabled={v <= -MAX_STAGE}
              aria-label={`${STAGE_LABEL[k]} senken`}
            >
              −
            </button>
            <b
              className={v > 0 ? "stage-up" : v < 0 ? "stage-down" : "muted"}
              style={{ minWidth: 22, textAlign: "center" }}
            >
              {v ? formatStage(v) : "0"}
            </b>
            <button
              type="button"
              className="btn-sm"
              onClick={() => change(k, 1)}
              disabled={v >= MAX_STAGE}
              aria-label={`${STAGE_LABEL[k]} erhöhen`}
            >
              +
            </button>
          </span>
        );
      })}
      {any ? (
        <button type="button" className="btn-sm btn-ghost" onClick={reset}>
          ↺ zurücksetzen
        </button>
      ) : null}
      <span className="tiny muted">±1 Würfel pro Stufe (Atk/SpAtk → Attacken, Def/SpDef → d4, Init)</span>
    </div>
  );
}
