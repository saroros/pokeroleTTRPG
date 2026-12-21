"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { RollResult } from "@/app/actions/dice";

type Ctx = { show: (r: RollResult) => void };
const RollContext = createContext<Ctx>({ show: () => {} });

export function useRollToast() {
  return useContext(RollContext);
}

/** Zeigt das letzte Würfelergebnis als Popup unten rechts. */
export function RollProvider({ children }: { children: React.ReactNode }) {
  const [result, setResult] = useState<RollResult | null>(null);
  const [stamp, setStamp] = useState(0);

  const show = useCallback((r: RollResult) => {
    setResult(r);
    setStamp((s) => s + 1);
  }, []);

  useEffect(() => {
    if (!result) return;
    const t = setTimeout(() => setResult(null), 12000);
    return () => clearTimeout(t);
  }, [result, stamp]);

  const big = result
    ? result.big ?? (result.hit === false
      ? "Daneben"
      : result.finalDamage ?? result.damage ?? result.title.match(/(-?\d+)\s*$/)?.[1] ?? null)
    : null;

  return (
    <RollContext.Provider value={{ show }}>
      {children}
      {result ? (
        <div key={stamp} className={`roll-toast${result.hit === false ? " miss" : ""}`} role="status">
          <button className="btn-sm btn-ghost close" onClick={() => setResult(null)} aria-label="Schliessen">
            ✕
          </button>
          <div className="title">{result.title}</div>
          {big != null ? <div className="big">{big}</div> : null}
          <ul>
            {result.lines.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </RollContext.Provider>
  );
}
