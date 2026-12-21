export function hpColor(ratio: number) {
  if (ratio > 0.5) return "#4ade80";
  if (ratio > 0.2) return "#facc15";
  return "#ef4444";
}

export default function HpBar({ current, max }: { current: number; max: number }) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0;
  return (
    <div className="hpbar" title={`${current} / ${max} KP`}>
      <div style={{ width: `${ratio * 100}%`, background: hpColor(ratio) }} />
    </div>
  );
}
