"use client";

import { useState } from "react";

export default function ShowdownExportButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function copy() {
    setError(null);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      setError("Zwischenablage blockiert – bitte unten manuell kopieren.");
    }
  }

  return (
    <div className="row">
      <button type="button" onClick={copy} disabled={!text.trim()}>
        📋 Showdown-Export
      </button>

      {copied ? <span className="small" style={{ color: "var(--accent)" }}>Kopiert!</span> : null}
      {error ? (
        <div className="small" style={{ color: "crimson", width: "100%" }}>
          {error}
          <textarea readOnly value={text} rows={10} style={{ width: "100%", marginTop: 8 }} />
        </div>
      ) : null}
    </div>
  );
}
