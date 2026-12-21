/** Schadenswürfel, bei Status-Abzug als „2d6 → 1d6“ markiert. */
export default function PowerCell({ powerDice, effective }: { powerDice: number | null; effective: number | null }) {
  if (!powerDice) return <>–</>;
  if (effective === powerDice) return <>{powerDice}d6</>;
  return (
    <span className="power-mod" title="Durch Status verändert">
      <s>{powerDice}d6</s> → {effective}d6
    </span>
  );
}
