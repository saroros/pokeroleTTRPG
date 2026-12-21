export const dynamic = "force-dynamic";

import Link from "next/link";
import { db } from "@/lib/db";
import { createTrainer } from "./actions/trainer";

export default async function Home() {
  const trainers = await db.trainer.findMany({
    where: { isNpc: false, dmOnly: false },
    orderBy: { createdAt: "desc" },
    include: {
      pokemons: {
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "asc" },
        select: { id: true, spriteUrl: true, speciesName: true },
      },
    },
  });

  return (
    <main>
      <h1>PokéTTRPG Team Builder</h1>

      <div className="home-grid">
        <section className="panel">
          <h2>Trainer</h2>
          {trainers.length === 0 ? <p className="muted">Noch keine Trainer – leg rechts einen an.</p> : null}
          <ul className="trainerList">
            {trainers.map((t) => (
              <li key={t.id}>
                <Link href={`/trainer/${t.slug}`}>{t.name}</Link>
                <span className="muted">Lvl {t.level}</span>
                <span className="mini-sprites">
                  {t.pokemons.map((p) =>
                    p.spriteUrl ? <img key={p.id} src={p.spriteUrl} alt={p.speciesName} title={p.speciesName} /> : null
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel panel-orange" id="neuertrainer" style={{ alignSelf: "start" }}>
          <h2>Neuer Trainer</h2>
          <form action={createTrainer}>
            <input name="name" placeholder="Name des Trainers" required />
            <label className="row small muted">
              Pokécoins
              <input name="money" type="number" defaultValue={0} min={0} style={{ width: 120 }} />
            </label>
            <textarea name="itemsNote" placeholder="Items (Notizen)" rows={3} />
            <button type="submit" className="btn-primary">
              Trainer erstellen
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
