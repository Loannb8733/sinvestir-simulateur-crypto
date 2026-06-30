/**
 * Pipeline de simulation — orchestre moteur de backtest + Monte Carlo + insight,
 * et prépare les données du graphe. Pur (prix injectés) → réutilisable & testable.
 *
 * @module lib/simulation
 */
import { runBacktest, type BacktestResult, type PricePoint } from "@/lib/math/dcaEngine";
import { projectMonteCarlo } from "@/lib/math/monteCarlo";
import { generateInsight, type Insight, type InsightFacts } from "@/lib/services/insightService";
import { coinLabel } from "@/lib/data/coins";
import type { SimState } from "@/lib/share";

/** Point du graphe : historique (`value`) puis projection (`p50` + `band`). */
export interface ChartPoint {
  date: string;
  value?: number;
  p50?: number;
  band?: [number, number];
}

export interface SimulationOutput {
  result: BacktestResult;
  chartData: ChartPoint[];
  insight: Insight;
  /** Faits chiffrés pour l'insight génératif optionnel (cf. ADR-0007). */
  facts: InsightFacts;
  /** Date de bascule historique → projection. */
  projectionStartDate: string;
}

const PROJECTION_DAYS = 365;
const PROJECTION_SIMULATIONS = 400;
const PROJECTION_SEED = 0xc0ffee;

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Sous-échantillonne en conservant premier & dernier points. */
function downsample<T>(arr: T[], maxPoints: number): T[] {
  if (arr.length <= maxPoints) return arr;
  const step = Math.ceil(arr.length / maxPoints);
  const out: T[] = [];
  for (let i = 0; i < arr.length; i += step) out.push(arr[i]);
  const last = arr[arr.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  return out;
}

export function runSimulation(state: SimState, prices: PricePoint[]): SimulationOutput {
  const input = {
    prices,
    contribution: state.amount,
    frequency: state.frequency,
    startDate: state.from,
    endDate: state.to,
  };
  const result = runBacktest(input);

  const windowPrices = prices.filter((p) => p.date >= state.from && p.date <= state.to);

  // Projection : prix futurs simulés × quantité détenue → valeur future du portefeuille.
  type ValueBand = { date: string; p10: number; p50: number; p90: number };
  let valueBands: ValueBand[] = [];
  try {
    const mc = projectMonteCarlo({
      history: windowPrices,
      horizonDays: PROJECTION_DAYS,
      simulations: PROJECTION_SIMULATIONS,
      seed: PROJECTION_SEED,
    });
    valueBands = mc.bands.map((b) => ({
      date: b.date,
      p10: round2(b.p10 * result.totalUnits),
      p50: round2(b.p50 * result.totalUnits),
      p90: round2(b.p90 * result.totalUnits),
    }));
  } catch {
    valueBands = [];
  }

  // Données du graphe (sous-échantillonnées pour la fluidité).
  const hist: ChartPoint[] = downsample(
    result.timeline.map((p) => ({ date: p.date, value: p.value })),
    250,
  ).map((p) => ({ date: p.date, value: p.value }));

  // Point-pont : le dernier point historique amorce aussi le cône (continuité visuelle).
  if (hist.length > 0) {
    const last = hist[hist.length - 1];
    last.p50 = last.value;
    last.band = [last.value as number, last.value as number];
  }

  const proj: ChartPoint[] = downsample(valueBands, 150).map((b) => ({
    date: b.date,
    p50: b.p50,
    band: [b.p10, b.p90] as [number, number],
  }));

  const chartData = [...hist, ...proj];
  const projectionStartDate = result.timeline.at(-1)?.date ?? state.to;

  const label = coinLabel(state.coinId);
  const insight = generateInsight({ coinLabel: label, prices: windowPrices, input, result });

  // Faits transmis au LLM (qui rédige, sans jamais recalculer).
  const facts: InsightFacts = {
    coinLabel: label,
    frequency: state.frequency,
    contributionsCount: result.contributionsCount,
    totalInvested: result.totalInvested,
    finalValue: result.finalValue,
    absoluteReturn: result.absoluteReturn,
    percentReturn: result.percentReturn,
    averageEntryPrice: result.averageEntryPrice,
    maxDrawdownPct: insight.stats.maxDrawdownPct,
    annualVolPct: insight.stats.annualVolPct,
    dcaVsLump: insight.stats.dcaVsLump,
    verdict: insight.verdict,
  };

  return { result, chartData, insight, facts, projectionStartDate };
}
