"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import type { Insight, InsightFacts } from "@/lib/services/insightService";

interface Props {
  insight: Insight;
  facts: InsightFacts;
}

export default function AiInsight({ insight, facts }: Props) {
  // Texte déterministe local = fallback garanti (cf. ADR-0007).
  const fallbackText = useMemo(() => insight.paragraphs.join("\n\n"), [insight]);
  const [shown, setShown] = useState("");
  const [done, setDone] = useState(false);
  const [live, setLive] = useState(false); // true = généré par le LLM en direct

  useEffect(() => {
    let cancelled = false;
    let interval: ReturnType<typeof setInterval> | undefined;
    const ctrl = new AbortController();
    setShown("");
    setDone(false);
    setLive(false);

    // Faux streaming sur le texte déterministe (si pas de LLM).
    const fakeStream = () => {
      let i = 0;
      interval = setInterval(() => {
        i += 3;
        if (i >= fallbackText.length) {
          setShown(fallbackText);
          setDone(true);
          if (interval) clearInterval(interval);
        } else {
          setShown(fallbackText.slice(0, i));
        }
      }, 14);
    };

    void (async () => {
      try {
        const res = await fetch("/api/insight", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(facts),
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) throw new Error("no-llm");

        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let acc = "";
        setLive(true);
        for (;;) {
          const { done: streamDone, value } = await reader.read();
          if (streamDone) break;
          if (cancelled) return;
          acc += dec.decode(value, { stream: true });
          setShown(acc);
        }
        if (cancelled) return;
        if (acc.trim().length === 0) {
          setLive(false);
          fakeStream();
          return;
        }
        setShown(acc.trim());
        setDone(true);
      } catch {
        if (cancelled) return;
        setLive(false);
        fakeStream();
      }
    })();

    return () => {
      cancelled = true;
      ctrl.abort();
      if (interval) clearInterval(interval);
    };
  }, [facts, fallbackText]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15 }}
      className="card p-5 sm:p-6"
    >
      <div className="mb-3 flex items-center gap-3">
        <span className="icon-badge h-9 w-9">
          <Sparkles size={16} className="text-gold" />
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-foreground-muted">
            Analyse S’investir
            {live && (
              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[9px] font-semibold tracking-normal text-primary">
                IA en direct
              </span>
            )}
          </p>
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
