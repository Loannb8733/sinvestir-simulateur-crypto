"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import type { Insight } from "@/lib/services/insightService";

interface Props {
  insight: Insight;
}

export default function AiInsight({ insight }: Props) {
  const full = useMemo(() => insight.paragraphs.join("\n\n"), [insight]);
  const [shown, setShown] = useState("");
  const [done, setDone] = useState(false);

  // Faux streaming caractère par caractère (effet haut de gamme, zéro coût).
  useEffect(() => {
    setShown("");
    setDone(false);
    let i = 0;
    const id = setInterval(() => {
      i += 3;
      if (i >= full.length) {
        setShown(full);
        setDone(true);
        clearInterval(id);
      } else {
        setShown(full.slice(0, i));
      }
    }, 14);
    return () => clearInterval(id);
  }, [full]);

  const toneRing =
    insight.verdict === "gain" ? "ring-gain/30" : insight.verdict === "loss" ? "ring-loss/30" : "ring-primary/30";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className={`glass rounded-2xl p-5 ring-1 sm:p-6 ${toneRing}`}
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="bg-golden grid h-8 w-8 place-items-center rounded-lg text-[#0a0f1a]">
          <Sparkles size={16} />
        </span>
        <div>
          <p className="text-xs uppercase tracking-widest text-foreground-muted">Analyse S’investir</p>
          <p className="text-gold-gradient text-lg font-bold leading-tight">{insight.headline}</p>
        </div>
      </div>

      <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
        {shown}
        {!done && <span className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-primary align-middle" />}
      </p>

      {done && (
        <p className="mt-4 border-t border-border pt-3 text-xs text-foreground-muted">{insight.disclaimer}</p>
      )}
    </motion.div>
  );
}
