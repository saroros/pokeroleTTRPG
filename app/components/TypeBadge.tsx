import { readableTextColor, TYPE_COLORS } from "@/lib/types";

function multLabel(mult: number) {
  if (mult === 0) return "0×";
  if (mult === 0.25) return "¼";
  if (mult === 0.5) return "½";
  return `${mult}×`;
}

export function TypeBadge({ type, mult }: { type: string; mult?: number }) {
  const key = (type ?? "").toLowerCase();
  const bg = TYPE_COLORS[key] ?? "#777777";
  return (
    <span className="type-badge" style={{ background: bg, color: readableTextColor(bg) }} title={key}>
      {key}
      {mult !== undefined ? <span>{multLabel(mult)}</span> : null}
    </span>
  );
}

export function TypeBadges({ types }: { types: string[] }) {
  if (!types?.length) return <span className="small muted">Typ: —</span>;
  return (
    <span className="row" style={{ gap: 4 }}>
      {types.map((t) => (
        <TypeBadge key={t} type={t} />
      ))}
    </span>
  );
}

function MatchupRow({ title, items }: { title: string; items: [string, number][] }) {
  return (
    <div className="row" style={{ gap: 4 }}>
      <span className="label">{title}</span>
      {items.length ? (
        items.map(([t, m]) => <TypeBadge key={t} type={t} mult={m} />)
      ) : (
        <span className="small muted">—</span>
      )}
    </div>
  );
}

export function Matchups({ typeMatchups }: { typeMatchups: Record<string, number> }) {
  const entries = Object.entries(typeMatchups ?? {});
  const weak = entries.filter(([, m]) => m > 1).sort((a, b) => b[1] - a[1]);
  const resist = entries.filter(([, m]) => m > 0 && m < 1).sort((a, b) => a[1] - b[1]);
  const immune = entries.filter(([, m]) => m === 0);

  return (
    <div className="matchups">
      <MatchupRow title="Schwächen" items={weak} />
      <MatchupRow title="Resistenzen" items={resist} />
      <MatchupRow title="Immunitäten" items={immune} />
    </div>
  );
}
