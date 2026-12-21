"use client";

import { useState } from "react";
import { DEFENSE_DIE, defenseReduction, defenseReductionForDie } from "@/lib/rules";

type Result = { kind: "Def" | "SpDef"; rolls: number[]; reduction: number };

function rollD4s(count: number) {
  const arr = new Uint32Array(Math.max(0, count));
  crypto.getRandomValues(arr);
  return Array.from(arr, (v) => (v % DEFENSE_DIE) + 1);
}

/**
 * Verteidigungswurf bei einem Angriff: pro Punkt Def (physisch) bzw. SpDef (speziell) ein d4.
 * 3 = −1 Schaden, 4 = −2 Schaden, 1–2 = nichts.
 */
export default function DefenseRoll({ defDice, spDefDice }: { defDice: number; spDefDice: number }) {
  const [result, setResult] = useState<Result | null>(null);

  const roll = (kind: Result["kind"], count: number) => {
    const rolls = rollD4s(count);
    setResult({ kind, rolls, reduction: defenseReduction(rolls) });
  };

  return (
    <div className="defense-roll">
      <div className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
        <button
          type="button"
          className="btn-sm"
          onClick={() => roll("Def", defDice)}
          title={`Physischer Angriff: ${defDice}d4 für die Verteidigung`}
        >
          🛡 Def {defDice}
        </button>
        <button
          type="button"
          className="btn-sm"
          onClick={() => roll("SpDef", spDefDice)}
          title={`Spezial-Angriff: ${spDefDice}d4 für die Verteidigung`}
        >
          ✨ SpDef {spDefDice}
        </button>
      </div>
      {result ? (
        <div className="defense-result" title="3 = −1, 4 = −2, 1–2 = nichts">
          <span className="pixel">−{result.reduction}</span>
          <span className="tiny muted">
            {result.kind}:{" "}
            {result.rolls.map((v, i) => (
              <span key={i} className={defenseReductionForDie(v) ? "die-hit" : undefined}>
                {v}
                {i < result.rolls.length - 1 ? " " : ""}
              </span>
            ))}
          </span>
          <button type="button" className="btn-sm btn-ghost" onClick={() => setResult(null)} aria-label="Ausblenden">
            ✕
          </button>
        </div>
      ) : null}
    </div>
  );
}
