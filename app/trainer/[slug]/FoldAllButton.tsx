"use client";

import { useState } from "react";

/** Klappt Werte & Attacken aller Pokémon-Karten gleichzeitig auf oder zu. */
export default function FoldAllButton() {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        const next = !open;
        document.querySelectorAll<HTMLDetailsElement>("details.card-fold").forEach((d) => (d.open = next));
        setOpen(next);
      }}
    >
      {open ? "▲ Alle zuklappen" : "▼ Alle aufklappen"}
    </button>
  );
}
