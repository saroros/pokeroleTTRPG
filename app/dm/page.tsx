export const dynamic = "force-dynamic";

import Link from "next/link";
import { db } from "@/lib/db";
import { asStats, CONDITIONS, prettyName } from "@/lib/types";
import { addPokemonToFight, addTeamToFight } from "@/app/actions/fight";
import { healTeam } from "@/app/actions/pokemon";
import HpBar from "@/app/components/HpBar";
import { TypeBadges } from "@/app/components/TypeBadge";
import DiceRoller from "@/app/components/DiceRoller";
import MoneyPanel from "./MoneyPanel";
import { createTrainer, setTrainerDmOnly } from "@/app/actions/trainer";

const CONDITION_LABEL = Object.fromEntries(CONDITIONS.map((c) => [c.value, c.label]));

type DmTrainer = Awaited<ReturnType<typeof loadTrainers>>[number];

function loadTrainers() {
  return db.trainer.findMany({
    where: { isNpc: false },
    orderBy: { name: "asc" },
    include: {
      pokemons: {
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "asc" },
        include: { fightEntry: { select: { id: true } } },
      },
    },
  });
}

function TrainerPanel({ t }: { t: DmTrainer }) {
  return (
    <section className={`panel${t.dmOnly ? " panel-dm" : ""}`}>
      <div className="row-between">
        <Link href={`/trainer/${t.slug}`}>
          <h3 style={{ margin: 0 }}>
            {t.dmOnly ? "🔒 " : ""}
            {t.name}
          </h3>
        </Link>
        <span className="small muted">
          Lvl {t.level} · ${t.money}
        </span>
      </div>

      <div style={{ marginTop: 8 }}>
        {t.pokemons.length === 0 ? <p className="small muted">Kein Team.</p> : null}
        {t.pokemons.map((m) => (
          <div key={m.id} className="dm-mon">
            {m.spriteUrl ? <img src={m.spriteUrl} alt={m.speciesName} width={44} height={44} /> : <span />}
            <div className="stack" style={{ gap: 3 }}>
              <div className="row" style={{ gap: 6 }}>
                <b>{m.nickname || prettyName(m.speciesName)}</b>
                <span className="tiny muted">Lv {m.level}</span>
                {m.condition !== "NONE" ? <span className="tiny">{CONDITION_LABEL[m.condition]}</span> : null}
              </div>
              <HpBar current={m.hpCurrent} max={m.hpMax} />
              <div className="row tiny muted" style={{ gap: 6 }}>
                <span>
                  {m.hpCurrent}/{m.hpMax} KP · Init {asStats(m.diceStats).speed}
                </span>
                <TypeBadges types={(Array.isArray(m.types) ? m.types : []) as string[]} />
              </div>
            </div>
            <form action={addPokemonToFight}>
              <input type="hidden" name="pokemonId" value={m.id} />
              <input type="hidden" name="trainerSlug" value={t.slug} />
              <button type="submit" className="btn-sm" disabled={!!m.fightEntry} title="Zum Kampf">
                {m.fightEntry ? "✓" : "⚔️"}
              </button>
            </form>
          </div>
        ))}
      </div>

      <div className="row" style={{ marginTop: 10 }}>
        <form action={addTeamToFight}>
          <input type="hidden" name="trainerSlug" value={t.slug} />
          <button type="submit" className="btn-sm">
            ⚔️ Ganzes Team
          </button>
        </form>
        <form action={healTeam}>
          <input type="hidden" name="trainerSlug" value={t.slug} />
          <button type="submit" className="btn-sm">
            ❤️ Heilen
          </button>
        </form>
        <form action={setTrainerDmOnly.bind(null, t.slug, !t.dmOnly)}>
          <button
            type="submit"
            className="btn-sm"
            title={t.dmOnly ? "Erscheint dann auf der Startseite für alle" : "Von der Startseite entfernen"}
          >
            {t.dmOnly ? "👁 Für Spieler sichtbar machen" : "🔒 Verstecken"}
          </button>
        </form>
      </div>
    </section>
  );
}

export default async function DMPage() {
  const [trainers, fightCount, config, shopCats] = await Promise.all([
    loadTrainers(),
    db.fightEntry.count(),
    db.fightConfig.findUnique({ where: { id: "global" } }),
    db.shopCategory.findMany({ select: { enabled: true } }),
  ]);
  const players = trainers.filter((t) => !t.dmOnly);
  const dmTrainers = trainers.filter((t) => t.dmOnly);
  const shopStats = { categories: shopCats.filter((c) => c.enabled).length, totalCategories: shopCats.length };

  return (
    <main>
      <div className="row-between">
        <h1>🎲 Spielleitung</h1>
        <Link href="/fight">
          <button type="button" className="btn-big btn-primary">
            ⚔️ Kampf ({fightCount}) · Runde {config?.round ?? 1}
          </button>
        </Link>
      </div>
      <p className="muted" style={{ marginTop: 8 }}>
        Alle Teams auf einen Blick. Pokémon hier direkt in den Kampf schicken.
      </p>

      <div className="fight-grid">
        <div className="dm-grid" style={{ marginTop: 0 }}>
          {players.map((t) => (
            <TrainerPanel key={t.id} t={t} />
          ))}
          <div className="dm-section-title">
            <h2>🔒 Trainer der Spielleitung</h2>
            <p className="small muted">Gegner, Arenaleiter, NPCs – nur hier sichtbar, nicht auf der Startseite.</p>
          </div>
          {dmTrainers.length === 0 ? <p className="small muted">Noch keine – rechts anlegen.</p> : null}
          {dmTrainers.map((t) => (
            <TrainerPanel key={t.id} t={t} />
          ))}
        </div>

        <aside className="side-stack">
          <MoneyPanel
            trainers={[...players, ...dmTrainers].map((t) => ({
              slug: t.slug,
              name: t.name,
              money: t.money,
              dmOnly: t.dmOnly,
            }))}
          />
          <section className="panel panel-orange">
            <h3>🔒 Trainer anlegen</h3>
            <p className="tiny muted">Nur für die Spielleitung – Spieler sehen ihn nicht in der Trainerliste.</p>
            <form action={createTrainer} className="stack" style={{ marginTop: 8 }}>
              <input type="hidden" name="dmOnly" value="1" />
              <input name="name" placeholder="z. B. Arenaleiter, Team Rocket …" required />
              <label className="row small muted">
                Pokécoins
                <input name="money" type="number" defaultValue={0} min={0} style={{ width: 110 }} />
              </label>
              <button type="submit" className="btn-primary">
                Trainer erstellen
              </button>
            </form>
          </section>
          <section className="panel panel-purple">
            <h3>🛒 Shop</h3>
            <p className="small">
              {(config?.shopOpen ?? true) ? "✅ geöffnet" : "⛔ geschlossen"} · {shopStats.categories} von{" "}
              {shopStats.totalCategories} Kategorien sichtbar
            </p>
            <Link href="/dm/shop">
              <button type="button" className="btn-primary" style={{ marginTop: 8 }}>
                Shop verwalten →
              </button>
            </Link>
          </section>
          <DiceRoller />
        </aside>
      </div>
    </main>
  );
}
