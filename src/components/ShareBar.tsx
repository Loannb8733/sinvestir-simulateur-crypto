"use client";

import { useState } from "react";
import { Link2, Code2, Check } from "lucide-react";
import { type SimState, buildShareUrl, buildEmbedCode } from "@/lib/share";

interface Props {
  state: SimState;
}

export default function ShareBar({ state }: Props) {
  const [copied, setCopied] = useState<"link" | "embed" | null>(null);

  async function copy(kind: "link" | "embed") {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const text = kind === "link" ? buildShareUrl(origin, state) : buildEmbedCode(origin, state);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      /* clipboard indisponible : on ignore silencieusement. */
    }
  }

  const btn =
    "flex items-center gap-2 rounded-lg border border-border bg-surface/50 px-3 py-2 text-sm text-foreground-muted transition hover:border-primary hover:text-foreground";

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={btn} onClick={() => copy("link")}>
        {copied === "link" ? <Check size={15} className="text-gain" /> : <Link2 size={15} />}
        {copied === "link" ? "Lien copié !" : "Copier le lien"}
      </button>
      <button type="button" className={btn} onClick={() => copy("embed")}>
        {copied === "embed" ? <Check size={15} className="text-gain" /> : <Code2 size={15} />}
        {copied === "embed" ? "Embed copié !" : "Copier le code d’intégration"}
      </button>
    </div>
  );
}
