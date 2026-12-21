export const dynamic = "force-dynamic";

import { db } from "@/lib/db";
import { asMoves, asStats, prettyName } from "@/lib/types";
import { addWildPokemon } from "@/app/actions/fight";
import DiceRoller from "@/app/components/DiceRoller";
import FightBoard, { type FightRow } from "./FightBoard";
import FightLog from "./FightLog";

export default async function FightPage() {
  const [config, entries, logs, trainers] = await Promise.all([
    db.fightConfig.findUnique({ where: { id: "global" } }),
    db.fightEntry.findMany({
      orderBy: { order: "asc" },
      include: { pokemon: { include: { trainer: true } } },
    }),
    db.fightLog.findMany({ orderBy: { createdAt: "desc" }, take: 80 }),
    db.trainer.findMany({ where: { isNpc: false }, orderBy: { name: "asc" }, select: { name: true, slug: true } }),
  ]);

  const rows: FightRow[] = entries.map((e) => {
    const mon = e.pokemon;
    return {
      entryId: e.id,
      pokemonId: mon.id,
      name: mon.nickname || prettyName(mon.speciesName),
      species: prettyName(mon.speciesName),
      level: mon.level,
      trainerName: mon.trainer.isNpc ? "Wild" : mon.trainer.name,
      trainerSlug: mon.trainer.isNpc ? null : mon.trainer.slug,
      isWild: mon.trainer.isNpc,
      spriteUrl: mon.spriteUrl,
      types: (Array.isArray(mon.types) ? mon.types : []) as string[],
      hpCurrent: mon.hpCurrent,
      hpMax: mon.hpMax,
      condition: mon.condition,
      initDice: asStats(mon.diceStats).speed,
      moves: asMoves(mon.moves).map((m) => ({
        name: m.name,
        type: m.type,
        damageClass: m.damageClass,
        powerDice: m.powerDice,
        accuracyDc: m.accuracyDc,
        flavorText: m.flavorText ?? null,
      })),
    };
  });

  return (
    <main>
      <h1>⚔️ Kampf</h1>

      <div className="fight-grid">
        <div>
          <FightBoard
            rows={rows}
            round={config?.round ?? 1}
            activeEntryId={config?.activeEntryId ?? ""}
            trainers={trainers}
          />
        </div>

        <aside className="side-stack">
          <DiceRoller />
          <FightLog logs={logs.map((l) => ({ ...l, createdAt: l.createdAt.toISOString() }))} />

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
            <p className="hint">Wilde Pokémon werden beim Entfernen gelöscht – ausser sie werden gefangen.</p>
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
