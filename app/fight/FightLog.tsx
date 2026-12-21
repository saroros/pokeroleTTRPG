"use client";

import { clearFightLog } from "@/app/actions/fight";

export type LogEntry = {
  id: string;
  kind: string;
  text: string;
  detail: string;
  createdAt: string;
};

export default function FightLog({ logs }: { logs: LogEntry[] }) {
  return (
    <section className="panel">
      <div className="row-between">
        <h3 style={{ margin: 0 }}>📜 Kampf-Log</h3>
        <form
          action={clearFightLog}
          onSubmit={(e) => {
            if (!window.confirm("Log wirklich leeren?")) e.preventDefault();
          }}
        >
          <button type="submit" className="btn-sm btn-ghost" disabled={logs.length === 0}>
            Leeren
          </button>
        </form>
      </div>
      <div className="fight-log">
        {logs.length === 0 ? <span className="small muted">Noch nichts passiert.</span> : null}
        {logs.map((l) => (
          <div key={l.id} className={`entry ${l.kind}`}>
            {l.kind !== "round" ? (
              <time dateTime={l.createdAt} suppressHydrationWarning>
                {new Date(l.createdAt).toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" })}
              </time>
            ) : null}
            {l.text}
            {l.detail ? <pre>{l.detail}</pre> : null}
          </div>
        ))}
      </div>
    </section>
  );
}
