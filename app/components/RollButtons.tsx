"use client";

import { useTransition } from "react";
import { rollMove, rollStat, type RollResult } from "@/app/actions/dice";
import type { StatKey } from "@/lib/rules";
import { useRollToast } from "./RollToast";

/** Würfelt eine Attacke (Treffer + Schaden). Optional mit Ziel für den Typ-Multiplikator. */
export function MoveRollButton({
  pokemonId,
  moveIndex,
  targetPokemonId,
  onResult,
  label = "🎲",
}: {
  pokemonId: string;
  moveIndex: number;
  targetPokemonId?: string;
  onResult?: (r: RollResult) => void;
  label?: string;
}) {
  const { show } = useRollToast();
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      className="btn-sm"
      disabled={pending}
      title="Attacke würfeln (Treffer + Schaden)"
      onClick={() =>
        start(async () => {
          const r = await rollMove({ pokemonId, moveIndex, targetPokemonId: targetPokemonId || undefined });
          show(r);
          onResult?.(r);
        })
      }
    >
      {pending ? "…" : label}
    </button>
  );
}

/** Klickbarer Würfelwert: würfelt (Stufe)d6. */
export function StatRollButton({
  pokemonId,
  statKey,
  dice,
}: {
  pokemonId: string;
  statKey: StatKey;
  dice: number;
}) {
  const { show } = useRollToast();
  const [pending, start] = useTransition();
  const isDefense = statKey === "defense" || statKey === "special-defense";

  return (
    <button
      type="button"
      className="dice-btn"
      disabled={pending}
      title={isDefense ? `Verteidigung: ${dice}d4 (3 = −1, 4 = −2 Schaden)` : `${dice}d6 würfeln`}
      onClick={() => start(async () => show(await rollStat({ pokemonId, statKey })))}
    >
      {pending ? "…" : dice}
    </button>
  );
}
