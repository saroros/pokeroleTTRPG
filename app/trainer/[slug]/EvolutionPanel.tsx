"use client";

import { useState, useTransition } from "react";
import { evolvePokemon, getEvolutionOptions, type EvolutionResult } from "@/app/actions/pokemon";
import { prettyName } from "@/lib/types";

/** Lädt mögliche Entwicklungen erst beim Aufklappen (spart PokéAPI-Anfragen). */
export default function EvolutionPanel({
  trainerSlug,
  pokemonId,
  level,
}: {
  trainerSlug: string;
  pokemonId: string;
  level: number;
}) {
  const [data, setData] = useState<EvolutionResult | null>(null);
  const [loading, startLoad] = useTransition();
  const [evolving, startEvolve] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    if (data || loading) return;
    startLoad(async () => setData(await getEvolutionOptions(pokemonId)));
  };

  const evolve = (target: string) => {
    if (!window.confirm(`Wirklich zu ${prettyName(target)} entwickeln?`)) return;
    setError(null);
    startEvolve(async () => {
      try {
        const fd = new FormData();
        fd.set("trainerSlug", trainerSlug);
        fd.set("pokemonId", pokemonId);
        fd.set("targetSpecies", target);
        await evolvePokemon(fd);
        setData(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    });
  };

  return (
    <details className="section" onToggle={(e) => (e.currentTarget.open ? load() : null)}>
      <summary>✨ Entwicklung</summary>
      <div className="stack" style={{ marginTop: 8 }}>
        {loading ? <span className="small muted">Lade Entwicklungen…</span> : null}
        {data && !data.ok ? <span className="small" style={{ color: "var(--danger)" }}>{data.error}</span> : null}
        {data?.ok && data.options.length === 0 ? (
          <span className="small muted">Keine weitere Entwicklung.</span>
        ) : null}
        {data?.ok
          ? data.options.map((o) => {
              const ready = o.minLevel != null && level >= o.minLevel;
              return (
                <div key={o.speciesName} className={`evo-option${ready ? " ready" : ""}`}>
                  <div style={{ flex: 1 }}>
                    <b>{prettyName(o.speciesName)}</b>
                    <div className="tiny muted">
                      {o.condition}
                      {ready ? " · bereit!" : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={ready ? "btn-sm btn-primary" : "btn-sm"}
                    disabled={evolving}
                    onClick={() => evolve(o.speciesName)}
                    title="Die Spielleitung entscheidet – Entwickeln ist immer möglich."
                  >
                    {evolving ? "…" : "Entwickeln"}
                  </button>
                </div>
              );
            })
          : null}
        {error ? <span className="small" style={{ color: "var(--danger)" }}>{error}</span> : null}
        <span className="tiny muted">
          Level, Spitzname, Attacken, Modifikatoren und erlittener Schaden bleiben erhalten.
        </span>
      </div>
    </details>
  );
}
