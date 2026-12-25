import type { PokemonInstance, ShopItem } from "@prisma/client";
import { diceTier } from "@/lib/rules";
import {
  asMoves,
  asStats,
  CONDITIONS,
  prettyName,
  STAT_KEYS,
  STAT_LABEL,
  type AvailableMove,
} from "@/lib/types";
import {
  addMoveManually,
  deletePokemon,
  movePokemonStatus,
  removeMove,
  updateHpCurrent,
  updateLevel,
  updatePokemonCondition,
  updatePokemonNotes,
  updateStatModifier,
} from "@/app/actions/pokemon";
import { addPokemonToFight } from "@/app/actions/fight";
import { Matchups, TypeBadge, TypeBadges } from "@/app/components/TypeBadge";
import HpBar from "@/app/components/HpBar";
import { MoveRollButton, StatRollButton } from "@/app/components/RollButtons";
import { AutoSubmitSelect, ConfirmButton } from "@/app/components/FormHelpers";
import EvolutionPanel from "./EvolutionPanel";
import PowerCell from "@/app/components/PowerCell";
import { conditionRule, effectivePowerDice } from "@/lib/conditions";
import { megaEvolvePokemon, revertMegaPokemon, unequipItem } from "@/app/actions/shop";
import { megaFormFor } from "@/lib/shop";
import { heldDefenseMods, heldEffectText, heldInitMod } from "@/lib/held-effects";

type Mon = PokemonInstance & { fightEntry?: { id: string } | null; heldItem?: ShopItem | null };

const STATUS_LABEL = { ACTIVE: "⭐ Team", BOX: "🖥️ Box", DEAD: "💀 Tot" } as const;
const CLASS_ICON: Record<string, string> = { physical: "⚔️", special: "✨", status: "🌀" };

function Hidden({ trainerSlug, pokemonId }: { trainerSlug: string; pokemonId: string }) {
  return (
    <>
      <input type="hidden" name="trainerSlug" value={trainerSlug} />
      <input type="hidden" name="pokemonId" value={pokemonId} />
    </>
  );
}

function StatTable({ trainerSlug, mon, canEvolve }: { trainerSlug: string; mon: Mon; canEvolve: boolean }) {
  const base = asStats(mon.baseStats);
  const defMods = heldDefenseMods(mon.heldItem?.slug, canEvolve);
  const bonus: Partial<Record<string, number>> = {
    defense: defMods.def,
    "special-defense": defMods.spDef,
    speed: heldInitMod(mon.heldItem?.slug),
  };
  const mods = asStats(mon.statMods);
  const dice = asStats(mon.diceStats);
  const preview = STAT_KEYS.filter((k) => k !== "hp")
    .map((k) => `${STAT_LABEL[k]} ${dice[k] + (bonus[k] ?? 0)}`)
    .join(" · ");

  return (
    <details className="section card-fold">
      <summary>
        📊 Werte <span className="fold-preview">{preview}</span>
      </summary>
      <table className="data-table">
        <thead>
          <tr>
            <th>Wert</th>
            <th>Basis</th>
            <th>Modifikator</th>
            <th>Würfel</th>
          </tr>
        </thead>
        <tbody>
          {STAT_KEYS.map((k) => (
            <tr key={k}>
              <td>
                <b>{STAT_LABEL[k]}</b>
              </td>
              <td>
                {base[k]} <span className="tiny muted">→ {diceTier(base[k])}</span>
              </td>
              <td>
                <form action={updateStatModifier} className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
                  <Hidden trainerSlug={trainerSlug} pokemonId={mon.id} />
                  <input type="hidden" name="statKey" value={k} />
                  <input name="modValue" type="number" defaultValue={mods[k]} key={`${k}-${mods[k]}`} />
                  <button type="submit" className="btn-sm" title="Modifikator speichern">
                    ✓
                  </button>
                </form>
              </td>
              <td>
                {k === "hp" ? (
                  <span className="pixel" style={{ fontSize: 20 }}>{dice[k]}</span>
                ) : (
                  <span className="row" style={{ gap: 4 }}>
                    <StatRollButton pokemonId={mon.id} statKey={k} dice={dice[k] + (bonus[k] ?? 0)} />
                    {bonus[k] ? (
                      <span className="tiny item-bonus" title={`durch ${mon.heldItem?.name}`}>
                        +{bonus[k]} 🎒
                      </span>
                    ) : null}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="hint">
        Würfelwert anklicken zum Würfeln: Atk/SpAtk/Init als d6, Def/SpDef als Verteidigung (d4: 3 = −1, 4 = −2 Schaden).
      </div>
    </details>
  );
}

function ReplaceSelect({ moves }: { moves: { name: string }[] }) {
  if (moves.length < 4) return null;
  return (
    <select name="replaceIndex" defaultValue="0" title="Welche Attacke ersetzen?" style={{ maxWidth: 130 }}>
      {moves.map((m, i) => (
        <option key={m.name} value={i}>
          ersetzt {prettyName(m.name)}
        </option>
      ))}
    </select>
  );
}

function Moves({ trainerSlug, mon }: { trainerSlug: string; mon: Mon }) {
  const moves = asMoves(mon.moves);
  const available = (Array.isArray(mon.availableMoves) ? mon.availableMoves : []) as AvailableMove[];
  const known = new Set(moves.map((m) => m.name));
  const learnable = available.filter((m) => !known.has(m.name));
  const newCount = learnable.filter((m) => m.learnedAt === mon.level).length;

  return (
    <details className="section card-fold" open={newCount > 0}>
      <summary>
        ⚔️ Attacken ({moves.length}/4)
        {newCount > 0 ? <span className="new-badge">{newCount} NEU</span> : null}
        <span className="fold-preview">{moves.map((m) => prettyName(m.name)).join(" · ") || "keine"}</span>
      </summary>

      <table className="data-table" style={{ marginTop: 6 }}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Typ</th>
            <th></th>
            <th>Power</th>
            <th>Acc</th>
            <th></th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {moves.map((m, idx) => (
            <tr key={`${m.name}-${idx}`}>
              <td>
                <span
                  title={m.flavorText ?? ""}
                  style={{
                    textDecoration: m.flavorText ? "underline dotted" : "none",
                    cursor: m.flavorText ? "help" : "default",
                  }}
                >
                  {prettyName(m.name)}
                </span>
                {m.flavorText ? <div className="tiny muted mobile-only">{m.flavorText}</div> : null}
              </td>
              <td>
                <TypeBadge type={m.type} />
              </td>
              <td title={m.damageClass}>{CLASS_ICON[m.damageClass] ?? "?"}</td>
              <td>
                <PowerCell powerDice={m.powerDice} effective={effectivePowerDice(m, mon.condition, mon.heldItem?.slug)} />
              </td>
              <td>{m.accuracyDc == null ? "–" : `DC ${m.accuracyDc}`}</td>
              <td>
                <MoveRollButton pokemonId={mon.id} moveIndex={idx} />
              </td>
              <td>
                <form action={removeMove}>
                  <Hidden trainerSlug={trainerSlug} pokemonId={mon.id} />
                  <input type="hidden" name="moveIndex" value={idx} />
                  <button type="submit" className="btn-sm btn-ghost" title="Attacke vergessen">
                    ✕
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <details style={{ marginTop: 10 }} open={newCount > 0}>
        <summary>
          📖 Lernbare Attacken ({learnable.length})
          {newCount > 0 ? <span className="new-badge">{newCount} NEU</span> : null}
        </summary>
        <div className="learn-list">
          {learnable.length === 0 ? <span className="small muted">Keine weiteren Level-Attacken.</span> : null}
          {learnable.map((m) => (
            <form key={m.name} action={addMoveManually}>
              <Hidden trainerSlug={trainerSlug} pokemonId={mon.id} />
              <input type="hidden" name="moveName" value={m.name} />
              <span className="name">
                {prettyName(m.name)} <span className="tiny muted">Lv {m.learnedAt}</span>
                {m.learnedAt === mon.level ? <span className="new-badge">NEU</span> : null}
              </span>
              <ReplaceSelect moves={moves} />
              <button type="submit" className="btn-sm">
                Lernen
              </button>
            </form>
          ))}

          <datalist id={`moves-${mon.id}`}>
            {learnable.map((m) => (
              <option key={m.name} value={m.name} />
            ))}
          </datalist>
          <form action={addMoveManually} style={{ marginTop: 6 }}>
            <Hidden trainerSlug={trainerSlug} pokemonId={mon.id} />
            <input
              name="moveName"
              placeholder="Andere Attacke (TM, Tutor…)"
              list={`moves-${mon.id}`}
              style={{ flex: 1 }}
            />
            <ReplaceSelect moves={moves} />
            <button type="submit" className="btn-sm">
              Lernen
            </button>
          </form>
        </div>
      </details>
    </details>
  );
}

function HeldItem({ mon, canEvolve }: { mon: Mon; canEvolve: boolean }) {
  const held = mon.heldItem;
  const canMega = !mon.megaBase && !!megaFormFor(held?.effect, mon.speciesName);

  const effectText = heldEffectText(held) || held?.description || "";
  const evioliteOff = held?.slug === "eviolite" && !canEvolve;

  return (
    <div className="section held-item">
     <div className="row-between">
      <div className="row" style={{ gap: 6 }}>
        <span className="small muted">Item</span>
        {held ? (
          <span className="row" style={{ gap: 4 }} title={held.description}>
            {held.spriteUrl ? <img src={held.spriteUrl} alt="" width={26} height={26} /> : null}
            <b className="small">{held.name}</b>
          </span>
        ) : (
          <span className="small muted">— (im Inventar „Tragen“)</span>
        )}
      </div>
      <div className="row" style={{ gap: 4 }}>
        {held && !mon.megaBase ? (
          <form action={unequipItem.bind(null, mon.id)}>
            <button type="submit" className="btn-sm btn-ghost" title="Zurück ins Inventar">
              Ablegen
            </button>
          </form>
        ) : null}
        {canMega ? (
          <form action={megaEvolvePokemon.bind(null, mon.id)}>
            <button type="submit" className="btn-sm btn-primary">
              💎 Mega-Entwickeln
            </button>
          </form>
        ) : null}
        {mon.megaBase ? (
          <form action={revertMegaPokemon.bind(null, mon.id)}>
            <button type="submit" className="btn-sm" title="Endet sonst automatisch mit „Kampf beenden“">
              ↩ Zurückverwandeln
            </button>
          </form>
        ) : null}
      </div>
     </div>
      {held && effectText ? (
        <div className="item-effect">
          🎒 {effectText}
          {evioliteOff ? " – wirkt nicht: kann sich nicht mehr entwickeln" : ""}
        </div>
      ) : null}
    </div>
  );
}

export default function PokemonCard({
  trainerSlug,
  mon,
  canEvolve = false,
}: {
  trainerSlug: string;
  mon: Mon;
  canEvolve?: boolean;
}) {
  const types = (Array.isArray(mon.types) ? mon.types : []) as string[];

  return (
    <div className={`pokemonCard condition-${(mon.condition ?? "NONE").toLowerCase()}`}>
      <div className="row" style={{ gap: 6 }}>
        {(["ACTIVE", "BOX", "DEAD"] as const).map((s) => (
          <form key={s} action={movePokemonStatus}>
            <Hidden trainerSlug={trainerSlug} pokemonId={mon.id} />
            <input type="hidden" name="status" value={s} />
            <button type="submit" className="btn-sm" disabled={mon.status === s}>
              {STATUS_LABEL[s]}
            </button>
          </form>
        ))}
        <span className="spacer" />
        <form action={addPokemonToFight}>
          <Hidden trainerSlug={trainerSlug} pokemonId={mon.id} />
          <button
            type="submit"
            className="btn-sm"
            disabled={!!mon.fightEntry}
            title={mon.fightEntry ? "Ist schon im Kampf" : "Zum Kampf hinzufügen"}
          >
            {mon.fightEntry ? "⚔️ im Kampf" : "⚔️ Kampf"}
          </button>
        </form>
        <form action={deletePokemon}>
          <Hidden trainerSlug={trainerSlug} pokemonId={mon.id} />
          <ConfirmButton
            className="btn-sm btn-danger"
            message={`${mon.nickname || prettyName(mon.speciesName)} wirklich löschen?`}
            title="Pokémon löschen"
          >
            🗑
          </ConfirmButton>
        </form>
      </div>

      <div className="card-header" style={{ marginTop: 6 }}>
        {mon.spriteUrl ? <img src={mon.spriteUrl} alt={mon.speciesName} width={72} height={72} /> : null}
        <div className="pokemon-name">
          {mon.megaBase ? <span className="mega-badge">MEGA</span> : null}
          {mon.nickname || prettyName(mon.speciesName)}
          {mon.nickname ? <span className="species">{prettyName(mon.speciesName)}</span> : null}
        </div>
      </div>

      <div className="row-between">
        <TypeBadges types={types} />
        <form action={updatePokemonCondition}>
          <Hidden trainerSlug={trainerSlug} pokemonId={mon.id} />
          <AutoSubmitSelect name="condition" defaultValue={mon.condition} key={`${mon.id}-${mon.condition}`}>
            {CONDITIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </AutoSubmitSelect>
        </form>
      </div>

      {conditionRule(mon.condition) ? (
        <div className="status-hint">
          {conditionRule(mon.condition)!.icon} {conditionRule(mon.condition)!.hint}
        </div>
      ) : null}

      <Matchups typeMatchups={(mon.typeMatchups ?? {}) as Record<string, number>} />

      <div className="section stack">
        <div className="row-between">
          <div className="row" style={{ gap: 4 }}>
            <span className="small muted">Lv</span>
            <form action={updateLevel}>
              <Hidden trainerSlug={trainerSlug} pokemonId={mon.id} />
              <input type="hidden" name="delta" value={-1} />
              <button type="submit" className="btn-sm" title="Level −1">
                −
              </button>
            </form>
            <form action={updateLevel} className="row" style={{ gap: 4 }}>
              <Hidden trainerSlug={trainerSlug} pokemonId={mon.id} />
              <input
                name="level"
                type="number"
                min={1}
                max={100}
                defaultValue={mon.level}
                key={`lv-${mon.level}`}
                style={{ width: 54 }}
              />
            </form>
            <form action={updateLevel}>
              <Hidden trainerSlug={trainerSlug} pokemonId={mon.id} />
              <input type="hidden" name="delta" value={1} />
              <button type="submit" className="btn-sm btn-primary" title="Level-up!">
                ▲ Level-up
              </button>
            </form>
          </div>

          <form action={updateHpCurrent} className="row" style={{ gap: 4 }}>
            <Hidden trainerSlug={trainerSlug} pokemonId={mon.id} />
            <span className="small muted">KP</span>
            <input
              name="hpCurrent"
              type="number"
              defaultValue={mon.hpCurrent}
              key={`hp-${mon.hpCurrent}`}
              style={{ width: 54 }}
            />
            <span className="hp-text">/ {mon.hpMax}</span>
            <button type="submit" className="btn-sm">
              ✓
            </button>
          </form>
        </div>
        <HpBar current={mon.hpCurrent} max={mon.hpMax} />
      </div>

      <HeldItem mon={mon} canEvolve={canEvolve} />

      <StatTable trainerSlug={trainerSlug} mon={mon} canEvolve={canEvolve} />
      <Moves trainerSlug={trainerSlug} mon={mon} />
      {!mon.megaBase ? <EvolutionPanel trainerSlug={trainerSlug} pokemonId={mon.id} level={mon.level} /> : null}

      <div className="section">
        <form action={updatePokemonNotes} className="stack">
          <Hidden trainerSlug={trainerSlug} pokemonId={mon.id} />
          <textarea name="notes" defaultValue={mon.notes ?? ""} rows={2} placeholder="Notizen…" />
          <button type="submit" className="btn-sm" style={{ justifySelf: "start" }}>
            Notiz speichern
          </button>
        </form>
      </div>
    </div>
  );
}
