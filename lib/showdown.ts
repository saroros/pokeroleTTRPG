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
  megaBase?: unknown;
  heldItem?: { slug: string; name: string; custom: boolean } | null;
  nickname?: string | null;
  level?: number | null;
  types?: unknown;
  moves?: unknown;
};

export function buildShowdownExport(mons: ExportMon[]) {
  const blocks = mons.map((mon) => {
    // Mega-Pokémon als Basisform exportieren – Showdown entwickelt im Kampf selbst
    const speciesName = (mon.megaBase as { speciesName?: string } | null)?.speciesName ?? mon.speciesName;
    const base = showdownSpecies(speciesName);
    const nickname = (mon.nickname ?? "").trim();
    let first = nickname ? `${nickname} (${base})` : base;
    if (mon.heldItem) first += ` @ ${mon.heldItem.custom ? mon.heldItem.name : prettyName(mon.heldItem.slug)}`;
    const lines = [first];

    lines.push(`Level: ${mon.level ?? 1}`);

    const types = Array.isArray(mon.types) ? (mon.types as string[]) : [];
    if (types.length > 0) lines.push(`Tera Type: ${titleCaseWord(types[0])}`);
    // Standard-Werte, damit in Showdown nichts mehr eingestellt werden muss
    lines.push("EVs: 84 HP / 84 Atk / 84 Def / 84 SpA / 84 SpD / 84 Spe");
    lines.push("IVs: 31 HP / 31 Atk / 31 Def / 31 SpA / 31 SpD / 31 Spe");

    for (const m of asMoves(mon.moves).slice(0, 4)) {
      if (m?.name) lines.push(`- ${prettyName(m.name)}`);
    }
    return lines.join("\n");
  });

  return blocks.join("\n\n") + "\n";
}
