import { randomInt } from "crypto";

/** Würfelt `count` Würfel mit `sides` Seiten (serverseitig, kryptografisch zufällig). */
export function rollDice(count: number, sides: number): number[] {
  const n = Math.max(0, Math.min(50, Math.trunc(count)));
  const s = Math.max(2, Math.min(1000, Math.trunc(sides)));
  return Array.from({ length: n }, () => randomInt(1, s + 1));
}

export function sum(values: number[]) {
  return values.reduce((a, b) => a + b, 0);
}

/** Lesbarer Text für eine Multiplikator-Zahl (0, ¼, ½, 1, 2, 4). */
export function effectivenessLabel(mult: number): string {
  if (mult === 0) return "keine Wirkung (0×)";
  if (mult <= 0.25) return "kaum effektiv (¼×)";
  if (mult < 1) return "nicht sehr effektiv (½×)";
  if (mult >= 4) return "extrem effektiv (4×)";
  if (mult > 1) return "sehr effektiv (2×)";
  return "normal (1×)";
}
