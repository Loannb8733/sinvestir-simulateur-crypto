/**
 * insightService — moteur d'insight expert DÉTERMINISTE (Coup de génie n°2).
 *
 * Génère un diagnostic personnalisé dans la voix éditoriale S'investir (cash,
 * pédagogique, centré sur la psychologie de l'investisseur), à partir des chiffres
 * réels du backtest : baisse maximale subie, volatilité, DCA vs lump-sum, posture
 * comportementale. Zéro IA payante, 100 % reproductible.
 *
 * @module lib/services/insightService
 */
import {
  runBacktest,
  type BacktestInput,
  type BacktestResult,
  type BacktestPoint,
  type PricePoint,
  type Frequency,
} from "@/lib/math/dcaEngine";
import { estimateParameters } from "@/lib/math/monteCarlo";
import { formatEUR, formatSignedEUR, formatSignedPct, formatPct } from "@/lib/format";

export interface InsightContext {
  coinLabel: string;
  prices: PricePoint[];
  input: BacktestInput;
  result: BacktestResult;
}

export interface Insight {
  headline: string;
  verdict: "gain" | "loss" | "neutral";
  paragraphs: string[];
  disclaimer: string;
  stats: {
    maxDrawdownPct: number;
    annualVolPct: number;
    dcaVsLump?: { dcaPct: number; lumpPct: number; deltaPct: number; dcaWins: boolean };
  };
}

/**
 * Faits chiffrés (déjà calculés) transmis à un éventuel LLM pour qu'il *rédige*
 * — sans jamais inventer de chiffre. Cf. ADR-0007.
 */
export interface InsightFacts {
  coinLabel: string;
  frequency: Frequency;
  contributionsCount: number;
  totalInvested: number;
  finalValue: number;
  absoluteReturn: number;
  percentReturn: number;
  averageEntryPrice: number;
  maxDrawdownPct: number;
  annualVolPct: number;
  dcaVsLump?: { dcaPct: number; lumpPct: number; deltaPct: number; dcaWins: boolean };
  verdict: "gain" | "loss" | "neutral";
}

/** Pire repli pic→creux de la valeur du portefeuille (fraction négative). */
function maxDrawdown(timeline: BacktestPoint[]): number {
  let peak = -Infinity;
  let worst = 0;
  for (const p of timeline) {
    if (p.value > peak) peak = p.value;
    if (peak > 0) {
      const dd = (p.value - peak) / peak;
      if (dd < worst) worst = dd;
    }
  }
  return worst;
}

function freqAdverb(freq: BacktestInput["frequency"]): string {
  switch (freq) {
    case "daily":
      return "chaque jour";
    case "weekly":
      return "chaque semaine";
    case "monthly":
      return "chaque mois";
    default:
      return "en une seule fois";
  }
}

function volSentence(annualVolPct: number): string {
  if (annualVolPct <= 0) return "";
  if (annualVolPct < 50)
    return `Sa volatilité annualisée tourne autour de ${formatPct(annualVolPct, 0)} — déjà nerveux pour un placement classique.`;
  if (annualVolPct < 100)
    return `Volatilité annualisée : ~${formatPct(annualVolPct, 0)}. C'est un grand huit, pas un livret A.`;
  return `Volatilité annualisée : ~${formatPct(annualVolPct, 0)} — des montagnes russes extrêmes.`;
}

function behaviorSentence(verdict: Insight["verdict"], ddPct: number): string {
  if (verdict === "gain")
    return `Si tu as tenu pendant les −${formatPct(ddPct, 0)}, tu as été payé pour ta patience, pas pour ton intuition.`;
  if (verdict === "loss")
    return `La perte fait partie du jeu. Ce qui distingue l'investisseur, ce n'est pas d'éviter les baisses, c'est de ne pas les transformer en panique.`;
  return `Le marché t'a globalement rendu ta mise. L'important reste le comportement, pas le hasard du timing.`;
}

export function generateInsight(ctx: InsightContext): Insight {
  const { coinLabel, prices, input, result } = ctx;
  const {
    totalInvested,
    finalValue,
    absoluteReturn,
    percentReturn,
    averageEntryPrice,
    contributionsCount,
  } = result;

  const verdict: Insight["verdict"] =
    absoluteReturn > 0 ? "gain" : absoluteReturn < 0 ? "loss" : "neutral";

  const ddPct = Math.abs(Math.round(maxDrawdown(result.timeline) * 1000) / 10);

  let annualVolPct = 0;
  try {
    annualVolPct = Math.round(estimateParameters(prices).volatility * Math.sqrt(365) * 1000) / 10;
  } catch {
    annualVolPct = 0;
  }

  let dcaVsLump: Insight["stats"]["dcaVsLump"];
  if (input.frequency !== "once" && totalInvested > 0) {
    try {
      const lump = runBacktest({ ...input, contribution: totalInvested, frequency: "once" });
      const deltaPct = Math.round((percentReturn - lump.percentReturn) * 100) / 100;
      dcaVsLump = {
        dcaPct: percentReturn,
        lumpPct: lump.percentReturn,
        deltaPct,
        dcaWins: percentReturn >= lump.percentReturn,
      };
    } catch {
      dcaVsLump = undefined;
    }
  }

  const paragraphs: string[] = [];

  // 1. Les chiffres bruts.
  const opener =
    verdict === "gain"
      ? "Beau résultat."
      : verdict === "loss"
        ? "Verdict sans détour : tu aurais perdu de l'argent."
        : "Résultat neutre.";
  const investLine =
    input.frequency === "once"
      ? `Tu as investi ${formatEUR(totalInvested)} en une seule fois sur ${coinLabel}.`
      : `Tu as investi ${formatEUR(input.contribution)} ${freqAdverb(input.frequency)} sur ${coinLabel}, soit ${formatEUR(totalInvested)} au total (${contributionsCount} versements).`;
  paragraphs.push(
    `${opener} ${investLine} Aujourd'hui, ça vaut ${formatEUR(finalValue)} — ${formatSignedPct(percentReturn)} (${formatSignedEUR(absoluteReturn)}). Ton prix de revient moyen : ${formatEUR(averageEntryPrice)}.`,
  );

  // 2. Le chemin / la psychologie.
  paragraphs.push(
    `Mais le rendement ne dit pas tout : le chemin compte autant. Sur la période, ton portefeuille a plongé jusqu'à −${formatPct(ddPct, 0)} sous son plus haut. ${volSentence(annualVolPct)} Traduction concrète : il a fallu encaisser ${coinLabel} en chute libre sans céder à la panique.`,
  );

  // 3. DCA vs lump-sum.
  if (dcaVsLump) {
    paragraphs.push(
      dcaVsLump.dcaWins
        ? `Ton arme, c'est le DCA. En lissant tes entrées, tu as fait ${formatSignedPct(dcaVsLump.dcaPct)} là où tout investir d'un coup au départ aurait donné ${formatSignedPct(dcaVsLump.lumpPct)}. Investir progressivement t'a protégé des pires points d'achat.`
        : `Ici, le tout-en-un-coup aurait mieux payé : ${formatSignedPct(dcaVsLump.lumpPct)} contre ${formatSignedPct(dcaVsLump.dcaPct)} en DCA — le marché était globalement haussier. Mais le DCA t'aurait épargné le stress d'entrer au plus haut. Performance brute contre sérénité : c'est un arbitrage, pas une évidence.`,
    );
  } else if (input.frequency === "once") {
    paragraphs.push(
      `Tu as misé en une seule fois : tout repose sur ton timing d'entrée. C'est l'approche la plus rentable quand le marché grimpe ensuite… et la plus douloureuse s'il s'effondre juste après. Le DCA aurait lissé ce risque de timing.`,
    );
  }

  // 4. Le comportement.
  paragraphs.push(
    `${behaviorSentence(verdict, ddPct)} La vraie question n'est jamais « combien ça rapporte », mais « est-ce que j'aurais tenu ? ». Horizon long, montants que tu peux supporter de voir fondre, et zéro décision sous le coup de l'émotion.`,
  );

  const headline =
    verdict === "neutral"
      ? coinLabel
      : `${formatSignedPct(percentReturn)} sur ${coinLabel}`;

  return {
    headline,
    verdict,
    paragraphs,
    disclaimer:
      "Backtest sur données historiques réelles — le passé ne préjuge pas du futur. Outil éducatif, pas un conseil en investissement.",
    stats: { maxDrawdownPct: ddPct, annualVolPct, dcaVsLump },
  };
}
