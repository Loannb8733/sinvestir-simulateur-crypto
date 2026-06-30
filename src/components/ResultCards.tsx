"use client";

import { motion, type Variants } from "framer-motion";
import type { BacktestResult } from "@/lib/math/dcaEngine";
import type { PriceSource } from "@/lib/services/priceService";
import { formatEUR, formatSignedEUR, formatSignedPct } from "@/lib/format";

const SOURCE_LABEL: Record<PriceSource, string> = {
  supabase: "cache Supabase",
  coingecko: "CoinGecko (live)",
  fixtures: "données de démo",
  memory: "cache mémoire",
};

interface Props {
  result: BacktestResult;
  source: PriceSource;
}

const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};

export default function ResultCards({ result, source }: Props) {
  const positive = result.absoluteReturn >= 0;
  const cards: { label: string; value: string; sub?: string; tone: string }[] = [
    { label: "Total investi", value: formatEUR(result.totalInvested), tone: "text-foreground" },
    { label: "Valeur finale", value: formatEUR(result.finalValue), tone: "text-primary" },
    {
      label: "Plus / moins-value",
      value: formatSignedEUR(result.absoluteReturn),
      sub: formatSignedPct(result.percentReturn),
      tone: positive ? "text-gain" : "text-loss",
    },
  ];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <motion.div key={c.label} variants={item} className="glass rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wide text-foreground-muted">{c.label}</p>
            <p className={`mt-1 text-2xl font-bold ${c.tone}`}>{c.value}</p>
            {c.sub && <p className={`text-sm font-medium ${c.tone}`}>{c.sub}</p>}
          </motion.div>
        ))}
      </div>
      <motion.p variants={item} className="text-xs text-foreground-muted">
        {result.contributionsCount} versement{result.contributionsCount > 1 ? "s" : ""} · prix de revient moyen{" "}
        {formatEUR(result.averageEntryPrice)} · source : {SOURCE_LABEL[source]}
      </motion.p>
    </motion.div>
  );
}
