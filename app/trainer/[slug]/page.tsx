export const dynamic = "force-dynamic";

import Link from "next/link";
import { db } from "@/lib/db";
import { buildShowdownExport } from "@/lib/showdown";
import { addPokemonToTrainer, healTeam } from "@/app/actions/pokemon";
import { incrementTrainerLevel, setTrainerDmOnly } from "@/app/actions/trainer";
import { addTeamToFight } from "@/app/actions/fight";
import ItemsBox from "./ItemsBox";
import CharacterSheetDrawer from "./CharacterSheetDrawer";
import DeleteTrainerButton from "./DeleteTrainerButton";
import ShowdownExportButton from "./ShowdownExportButton";
import PokemonCard from "./PokemonCard";
import Inventory from "./Inventory";
import FoldAllButton from "./FoldAllButton";
import { ensureShopSeeded } from "@/lib/shop-seed";
import { displayMonName } from "@/lib/types";
import { parseEffect } from "@/lib/shop";
import { machineMoves } from "@/lib/pokeapi";
import { baseSpeciesName } from "@/lib/mega";
import { canStillEvolve } from "@/lib/held-triggers";

/** Alphabetisch (deutsch, Zahlen natürlich: TM007 vor TM126) */
const byName = (a: string, b: string) => a.localeCompare(b, "de", { numeric: true, sensitivity: "base" });

export default async function TrainerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await ensureShopSeeded();

  const [trainer, catalog] = await Promise.all([
    db.trainer.findUnique({
      where: { slug },
      include: {
        pokemons: {
          orderBy: { createdAt: "desc" },
          include: { fightEntry: { select: { id: true } }, heldItem: true },
        },
        inventory: {
          include: { item: { include: { category: true } } },
        },
      },
    }),
    db.shopItem.findMany({
      orderBy: [{ category: { sort: "asc" } }, { sort: "asc" }],
      select: { id: true, name: true, category: { select: { name: true, sort: true } } },
    }),
  ]);

  if (!trainer) {
    return (
      <main>
        <h1>Trainer</h1>
        <p>
          Kein Trainer gefunden für <code>{slug}</code>.
        </p>
        <Link href="/">
          <button type="button" style={{ marginTop: 24 }}>
            ← Zur Startseite
          </button>
        </Link>
      </main>
    );
  }

  const active = trainer.pokemons.filter((p) => p.status === "ACTIVE");
  const box = trainer.pokemons.filter((p) => p.status === "BOX");
  const dead = trainer.pokemons.filter((p) => p.status === "DEAD");

  const inventory = [...trainer.inventory]
    .sort((a, b) => a.item.category.sort - b.item.category.sort || byName(a.item.name, b.item.name))
    .map((r) => ({
      id: r.id,
      quantity: r.quantity,
      item: {
        id: r.item.id,
        name: r.item.name,
        spriteUrl: r.item.spriteUrl,
        effect: r.item.effect,
        description: r.item.description,
        categoryName: r.item.category.name,
      },
    }));
  // TMs im Inventar: welches Pokémon kann welche lernen? (PokéAPI, gecacht)
  const tmMovesInInventory = inventory
    .map((r) => parseEffect(r.item.effect))
    .flatMap((e) => (e.kind === "tm" ? [e.move] : []));
  const invMons = await Promise.all(
    [...active, ...box].map(async (m) => {
      let tmMoves: string[] = [];
      if (tmMovesInInventory.length > 0) {
        try {
          const learnable = await machineMoves(baseSpeciesName(m));
          tmMoves = tmMovesInInventory.filter((mv) => learnable.has(mv));
        } catch {
          tmMoves = [];
        }
      }
      return {
        id: m.id,
        name: displayMonName(m),
        status: m.status,
        moves: (Array.isArray(m.moves) ? (m.moves as { name: string }[]) : []).map((x) => x.name),
        tmMoves,
      };
    })
  );
  // Evolith wirkt nur, wenn sich das Pokémon noch entwickeln kann
  const canEvolve = new Map(
    await Promise.all(trainer.pokemons.map(async (m) => [m.id, await canStillEvolve(m)] as const))
  );

  return (
    <main>
      <div className="trainer-header">
        <h1>{trainer.name}</h1>
        <div className="trainer-level">
          <span className="small muted">Lvl</span>
          <span className="pixel">{trainer.level ?? 1}</span>
        </div>
        <form action={incrementTrainerLevel}>
          <input type="hidden" name="trainerSlug" value={trainer.slug} />
          <button type="submit" className="btn-primary">
            ▲ Level-up
          </button>
        </form>
        {trainer.dmOnly ? (
          <form action={setTrainerDmOnly.bind(null, trainer.slug, false)} className="row" style={{ gap: 6 }}>
            <span className="dm-badge" title="Erscheint nicht auf der Startseite">
              🔒 nur Spielleitung
            </span>
            <button type="submit" className="btn-sm" title="Erscheint dann auf der Startseite für alle">
              👁 Für Spieler sichtbar machen
            </button>
          </form>
        ) : null}
      </div>

      <div className="row" style={{ marginTop: 12 }}>
        <CharacterSheetDrawer
          trainerSlug={trainer.slug}
          initialSheet={trainer.characterSheet}
          initialBackstory={trainer.backstory}
          initialFavoriteLegendary={trainer.favoriteLegendary}
        />
        <Inventory
          trainerSlug={trainer.slug}
          inventory={inventory}
          pokemons={invMons}
          catalog={[...catalog].sort((a, b) => a.category.sort - b.category.sort || byName(a.name, b.name)).map((c) => ({ id: c.id, name: c.name, categoryName: c.category.name }))}
        />
        <form action={addTeamToFight}>
          <input type="hidden" name="trainerSlug" value={trainer.slug} />
          <button type="submit" title="Alle kampffähigen Team-Pokémon in den Kampf schicken">
            ⚔️ Team in den Kampf
          </button>
        </form>
        <Link href="/fight">
          <button type="button">Zum Kampf →</button>
        </Link>
        <form action={healTeam}>
          <input type="hidden" name="trainerSlug" value={trainer.slug} />
          <button type="submit" title="Alle KP auffüllen & Zustände heilen (ausser Tote)">
            ❤️ Pokémon-Center
          </button>
        </form>
      </div>

      <div id="add-stuff">
        <section id="addmon" className="panel-orange">
          <h2>Pokémon hinzufügen</h2>
          <form action={addPokemonToTrainer} className="stack" style={{ maxWidth: 520 }}>
            <input type="hidden" name="trainerSlug" value={trainer.slug} />
            <input name="speciesName" placeholder="Name oder Nr. (pikachu / 25)" required />
            <input name="nickname" placeholder="Spitzname (optional)" />
            <label className="row small muted">
              Level
              <input name="level" type="number" defaultValue={5} min={1} max={100} style={{ width: 70 }} />
            </label>
            <select name="status" defaultValue={active.length < 6 ? "ACTIVE" : "BOX"}>
              <option value="ACTIVE">⭐ Team</option>
              <option value="BOX">🖥️ Box</option>
              <option value="DEAD">💀 Tot</option>
            </select>
            <button type="submit" className="btn-primary">
              Pokémon hinzufügen
            </button>
            <span className="hint">Englische Namen wie in der PokéAPI, z. B. „mr-mime“ oder „vulpix-alola“.</span>
          </form>
        </section>
        <ItemsBox trainerSlug={trainer.slug} initialItems={trainer.itemsNote ?? ""} initialMoney={trainer.money ?? 0} />
      </div>

      <section className="mons-section">
        <div className="row-between">
          <h2>Team ({active.length}/6)</h2>
          <div className="row">
            <FoldAllButton />
            <ShowdownExportButton text={buildShowdownExport(active)} />
          </div>
        </div>
        <div className="mons">
          {active.map((m) => (
            <PokemonCard key={m.id} trainerSlug={trainer.slug} mon={m} canEvolve={canEvolve.get(m.id) ?? false} />
          ))}
          {active.length === 0 ? <p className="muted">Noch keine Pokémon im Team.</p> : null}
        </div>
      </section>

      <section className="mons-section">
        <h2>Box ({box.length})</h2>
        <div className="mons">
          {box.map((m) => (
            <PokemonCard key={m.id} trainerSlug={trainer.slug} mon={m} canEvolve={canEvolve.get(m.id) ?? false} />
          ))}
          {box.length === 0 ? <p className="muted">Die Box ist leer.</p> : null}
        </div>
      </section>

      {dead.length > 0 ? (
        <section className="mons-section">
          <h2>Friedhof ({dead.length})</h2>
          <div className="mons">
            {dead.map((m) => (
              <PokemonCard key={m.id} trainerSlug={trainer.slug} mon={m} canEvolve={canEvolve.get(m.id) ?? false} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="row" style={{ marginTop: 48 }}>
        <Link href={trainer.dmOnly ? "/dm" : "/"}>
          <button type="button">{trainer.dmOnly ? "← Zur Spielleitung" : "← Zur Startseite"}</button>
        </Link>
        <span className="spacer" />
        <DeleteTrainerButton trainerSlug={trainer.slug} />
      </div>
    </main>
  );
}
