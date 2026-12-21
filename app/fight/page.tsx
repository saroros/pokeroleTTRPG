export const dynamic = "force-dynamic";

import { db } from "@/lib/db";
import { asMoves, asStats, prettyName } from "@/lib/types";
import { megaFormFor } from "@/lib/shop";
import { heldDefenseMods, heldEffectText } from "@/lib/held-effects";
import { canStillEvolve } from "@/lib/held-triggers";
import { asStages, envDefenseMods, weatherRule } from "@/lib/battle-env";
import { addWildPokemon } from "@/app/actions/fight";
import FightBoard, { type FightRow } from "./FightBoard";

/** Hintergrundfarben für die Trainer-Labels (weisse Schrift gut lesbar) */
const TRAINER_COLORS = [
  "#2471a3",
  "#1e8449",
  "#b9770e",
  "#7d3c98",
  "#148f77",
  "#b03a7e",
  "#a04000",
  "#2e4053",
  "#c0392b",
  "#5d6d7e",
];
const WILD_COLOR = "#4d5656";

export default async function FightPage() {
  const [config, entries] = await Promise.all([
    db.fightConfig.findUnique({ where: { id: "global" } }),
    db.fightEntry.findMany({
      orderBy: { order: "asc" },
      include: { pokemon: { include: { trainer: true, heldItem: true } } },
    }),
  ]);

  // Feste Farbe pro Trainer: nach Erstellungsdatum der Trainer im Kampf durchnummeriert
  const fightTrainers = [
    ...new Map(
      entries.filter((e) => !e.pokemon.trainer.isNpc).map((e) => [e.pokemon.trainer.id, e.pokemon.trainer]),
    ).values(),
  ].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const trainerColors = new Map(fightTrainers.map((t, i) => [t.id, TRAINER_COLORS[i % TRAINER_COLORS.length]]));

  const rows: FightRow[] = await Promise.all(
    entries.map(async (e) => {
      const mon = e.pokemon;
      const defMods = heldDefenseMods(mon.heldItem?.slug, await canStillEvolve(mon));
      const envDef = envDefenseMods((Array.isArray(mon.types) ? mon.types : []) as string[], config ?? undefined);
      return {
        entryId: e.id,
        pokemonId: mon.id,
        name: mon.nickname || prettyName(mon.speciesName),
        species: prettyName(mon.speciesName),
        level: mon.level,
        trainerName: mon.trainer.isNpc ? "Wild" : mon.trainer.dmOnly ? "Gegner" : mon.trainer.name,
        // Trainer der Spielleitung werden für die Spieler nicht verlinkt
        trainerSlug: mon.trainer.isNpc || mon.trainer.dmOnly ? null : mon.trainer.slug,
        trainerColor: mon.trainer.isNpc ? WILD_COLOR : (trainerColors.get(mon.trainer.id) ?? TRAINER_COLORS[0]),
        isWild: mon.trainer.isNpc,
        isEnemy: mon.trainer.isNpc || mon.trainer.dmOnly,
        spriteUrl: mon.spriteUrl,
        types: (Array.isArray(mon.types) ? mon.types : []) as string[],
        hpCurrent: mon.hpCurrent,
        hpMax: mon.hpMax,
        condition: mon.condition,
        conditionTurns: mon.conditionTurns,
        heldItemName: mon.heldItem?.name ?? "",
        heldItemSprite: mon.heldItem?.spriteUrl ?? "",
        heldItemSlug: mon.heldItem?.slug ?? null,
        heldEffect: heldEffectText(mon.heldItem),
        isMega: !!mon.megaBase,
        canMega: !mon.megaBase && !!megaFormFor(mon.heldItem?.effect, mon.speciesName),
        initDice: asStats(mon.diceStats).speed,
        // Verteidigungswürfel inkl. Item & Wetter (Stufen rechnet FightBoard dazu)
        defDice: asStats(mon.diceStats).defense + defMods.def + envDef.def,
        spDefDice: asStats(mon.diceStats)["special-defense"] + defMods.spDef + envDef.spDef,
        defBonus: [
          defMods.def + defMods.spDef > 0 ? (mon.heldItem?.name ?? "") : "",
          envDef.def + envDef.spDef > 0 ? weatherRule(config?.weather).label : "",
        ]
          .filter(Boolean)
          .join(", "),
        stages: asStages(e.stages),
        moves: asMoves(mon.moves).map((m) => ({
          name: m.name,
          type: m.type,
          damageClass: m.damageClass,
          powerDice: m.powerDice,
          accuracyDc: m.accuracyDc,
          flavorText: m.flavorText ?? null,
        })),
      };
    }),
  );

  return (
    <main>
      <h1>⚔️ Kampf</h1>

      <div className="fight-grid">
        <div>
          <FightBoard
            rows={rows}
            round={config?.round ?? 1}
            activeEntryId={config?.activeEntryId ?? ""}
            turnNote={config?.turnNote ?? ""}
            weather={config?.weather ?? "NONE"}
            terrain={config?.terrain ?? "NONE"}
          />
        </div>

        <aside className="side-stack">
          <section className="panel panel-orange">
            <h3>🌿 Wildes Pokémon</h3>
            <form action={addWildPokemon} className="stack">
              <input name="speciesName" placeholder="Name oder Nr. (z. B. rattata)" required />
              <div className="row">
                <label className="row small muted">
                  Lv
                  <input name="level" type="number" min={1} max={100} defaultValue={5} style={{ width: 60 }} />
                </label>
                <label className="row small muted">
                  Anzahl
                  <input name="count" type="number" min={1} max={6} defaultValue={1} style={{ width: 50 }} />
                </label>
              </div>
              <input name="nickname" placeholder="Name (optional, z. B. Boss-Rattfratz)" />
              <button type="submit" className="btn-primary">
                In den Kampf
              </button>
            </form>
            <p className="hint">Wilde Pokémon werden beim Entfernen oder „Kampf beenden“ gelöscht.</p>
          </section>

          <section className="panel">
            <h3>Gegner-Bild</h3>
            <div className="row">
              <form action="/api/fight/upload" method="post" encType="multipart/form-data" className="row">
                <input name="file" type="file" accept="image/png,image/jpeg" style={{ maxWidth: 200 }} />
                <button type="submit" className="btn-sm">
                  Upload
                </button>
              </form>
              <form action="/api/fight/clear" method="post">
                <button type="submit" className="btn-sm btn-ghost">
                  Entfernen
                </button>
              </form>
            </div>
            {config?.headerImageDataUrl ? (
              <img
                src={config.headerImageDataUrl}
                alt="Gegner"
                style={{ maxWidth: "100%", marginTop: 12, display: "block" }}
              />
            ) : (
              <p className="hint">Kein Bild hochgeladen. PNG/JPG, max. 2 MB.</p>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
