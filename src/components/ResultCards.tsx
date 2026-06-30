"use client";

import { motion, type Variants } from "framer-motion";
import type { BacktestResult } from "@/lib/math/dcaEngine";
import type { PriceSource } from "@/lib/services/priceService";
import { formatEUR, formatSignedEUR, formatSignedPct } from "@/lib/format";

const SOURCE_LABEL: Record<PriceSource, string> = {
  supabase: "cache Supabase",
  binance: "Binance (live)",
  coingecko: "CoinGecko (live)",
  fixtures: "données de démo",
  memory: "cache mémoire",
};

interface Props {
  result: BacktestResult;
  source: PriceSource;
  coinLabel: string;
}

const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};

export default function ResultCards({ result, source, coinLabel }: Props) {
  const positive = result.absoluteReturn >= 0;
  const accent = positive ? "text-gain" : "text-loss";

  // Barre de proportion : investi (bleu) vs +/- value (or si gain, rouge si perte).
  const denom = positive ? result.finalValue : result.totalInvested || 1;
  const bluePct = positive ? (result.totalInvested / denom) * 100 : (result.finalValue / denom) * 100;
  const accentPct = Math.max(0, 100 - bluePct);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-4">
      {/* Carte principale : valeur finale + sous-stats + barre de proportion */}
      <motion.div variants={item} className="card p-5">
        <p className="text-sm text-foreground-muted">Valeur finale</p>
        <p className="mt-1 text-3xl font-bold">
          {formatEUR(result.finalValue)} <span className="text-sm font-medium text-foreground-muted">EUR</span>
        </p>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="text-primary">
            Total investi <b className="font-semibold">{formatEUR(result.totalInvested)}</b>
          </span>
          <span className={accent}>
            {positive ? "Plus-value" : "Moins-value"}{" "}
            <b className="font-semibold">{formatSignedEUR(result.absoluteReturn)}</b>
          </span>
        </div>
        <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-surface">
          <div className="bg-primary" style={{ width: `${bluePct}%` }} />
          <div className={positive ? "bg-gold" : "bg-loss"} style={{ width: `${accentPct}%` }} />
        </div>
      </motion.div>

      {/* Deux cartes stats */}
      <div className="grid grid-cols-2 gap-4">
        <motion.div variants={item} className="card p-4">
          <p className="text-xs uppercase tracking-wide text-foreground-muted">Performance</p>
          <p className={`mt-2 text-2xl font-bold sm:text-3xl ${accent}`}>{formatSignedPct(result.percentReturn)}</p>
        </motion.div>
        <motion.div variants={item} className="card p-4">
          <p className="text-xs uppercase tracking-wide text-foreground-muted">Prix de revient moyen</p>
          <p className="mt-2 text-2xl font-bold sm:text-3xl">{formatEUR(result.averageEntryPrice)}</p>
          <p className="text-xs text-foreground-muted">
            {result.contributionsCount} versement{result.contributionsCount > 1 ? "s" : ""}
          </p>
        </motion.div>
      </div>

      {/* Résumé */}
      <motion.div variants={item} className="card p-4 text-sm leading-relaxed text-foreground-muted">
        Sur la période, {coinLabel} transforme{" "}
        <b className="font-semibold text-foreground">{formatEUR(result.totalInvested)}</b> investis en{" "}
        <b className="font-semibold text-foreground">{formatEUR(result.finalValue)}</b> — soit{" "}
        <b className={`font-semibold ${accent}`}>{formatSignedPct(result.percentReturn)}</b>.
      </motion.div>

      <motion.p variants={item} className="text-xs text-foreground-muted">
        Source des prix : {SOURCE_LABEL[source]}
      </motion.p>
    </motion.div>
  );
}
