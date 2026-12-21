import { asMoves, prettyName } from "./types";

function titleCaseWord(w: string) {
  return w ? w[0].toUpperCase() + w.slice(1) : w;
}

/** "geodude-alola" -> "Geodude-Alola" */
function showdownSpecies(name: string) {
  return name.split("-").map(titleCaseWord).join("-");
}

type ExportMon = {
  speciesName: string;
  nickname?: string | null;
  level?: number | null;
  types?: unknown;
  moves?: unknown;
};

export function buildShowdownExport(mons: ExportMon[]) {
  const blocks = mons.map((mon) => {
    const base = showdownSpecies(mon.speciesName);
    const nickname = (mon.nickname ?? "").trim();
    const lines = [nickname ? `${nickname} (${base})` : base];

    lines.push(`Level: ${mon.level ?? 1}`);

    const types = Array.isArray(mon.types) ? (mon.types as string[]) : [];
    if (types.length > 0) lines.push(`Tera Type: ${titleCaseWord(types[0])}`);

    for (const m of asMoves(mon.moves).slice(0, 4)) {
      if (m?.name) lines.push(`- ${prettyName(m.name)}`);
    }
    return lines.join("\n");
  });

  return blocks.join("\n\n") + "\n";
}
