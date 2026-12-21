"use client";

import { useState, useTransition } from "react";
import { rollCustom } from "@/app/actions/dice";
import { useRollToast } from "./RollToast";

const PRESETS = [
  { label: "d20", count: 1, sides: 20 },
  { label: "d6", count: 1, sides: 6 },
  { label: "2d6", count: 2, sides: 6 },
  { label: "d100", count: 1, sides: 100 },
];

/** Freier Würfelwurf (z. B. 3d6+2). Ergebnis landet im Kampf-Log. */
export default function DiceRoller() {
  const { show } = useRollToast();
  const [pending, start] = useTransition();
  const [count, setCount] = useState(1);
  const [sides, setSides] = useState(20);
  const [modifier, setModifier] = useState(0);
  const [label, setLabel] = useState("");

  const roll = (c: number, s: number, m = 0) =>
    start(async () => show(await rollCustom({ count: c, sides: s, modifier: m, label })));

  return (
    <section className="panel">
      <h3>🎲 Würfeln</h3>
      <div className="row">
        {PRESETS.map((p) => (
          <button key={p.label} type="button" disabled={pending} onClick={() => roll(p.count, p.sides)}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <input
          type="number"
          min={1}
          max={50}
          value={count}
          onChange={(e) => setCount(Math.max(1, parseInt(e.target.value || "1", 10)))}
          style={{ width: 56 }}
          aria-label="Anzahl Würfel"
        />
        <span>d</span>
        <input
          type="number"
          min={2}
          max={1000}
          value={sides}
          onChange={(e) => setSides(Math.max(2, parseInt(e.target.value || "6", 10)))}
          style={{ width: 64 }}
          aria-label="Seiten"
        />
        <span>+</span>
        <input
          type="number"
          value={modifier}
          onChange={(e) => setModifier(parseInt(e.target.value || "0", 10) || 0)}
          style={{ width: 56 }}
          aria-label="Modifikator"
        />
        <button type="button" className="btn-primary" disabled={pending} onClick={() => roll(count, sides, modifier)}>
          Würfeln
        </button>
      </div>
      <input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Wer würfelt wofür? (optional)"
        style={{ width: "100%", marginTop: 10 }}
        maxLength={60}
      />
    </section>
  );
}
