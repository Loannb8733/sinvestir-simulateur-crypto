/**
 * monteCarlo.ts — Projection probabiliste future (cf. ADR-0004, Coup de génie n°1).
 *
 * À partir de la série historique réelle, on estime le **drift** (tendance) et la
 * **volatilité** journalière (sur les log-rendements), puis on simule des milliers
 * de trajectoires futures via un **mouvement brownien géométrique (GBM)**. On en
 * extrait les bandes **P10 / P50 / P90**.
 *
 * Philosophie : on **ne prédit pas** le prix, on **modélise l'incertitude**.
 *
 * Pur & déterministe (PRNG seedé) → testable et reproductible.
 *
 * @module lib/math/monteCarlo
 */
import type { PricePoint } from "./dcaEngine";

export interface MonteCarloInput {
  /** Série historique (pour estimer drift & volatilité). */
  history: PricePoint[];
  /** Nombre de jours à projeter. */
  horizonDays: number;
  /** Nombre de trajectoires simulées (défaut 1000). */
  simulations?: number;
  /** Graine du générateur pseudo-aléatoire (défaut fixe → reproductible). */
  seed?: number;
}

/** Bande de confiance pour un jour projeté. */
export interface ProjectionBand {
  date: string;
  /** 10ᵉ percentile (scénario pessimiste). */
  p10: number;
  /** Médiane (scénario central). */
  p50: number;
  /** 90ᵉ percentile (scénario optimiste). */
  p90: number;
}

export interface MonteCarloResult {
  /** Dernier prix connu (point de départ de la projection). */
  startPrice: number;
  /** Drift journalier estimé (moyenne des log-rendements). */
  dailyDrift: number;
  /** Volatilité journalière estimée (écart-type des log-rendements). */
  dailyVolatility: number;
  /** Bandes P10/P50/P90, un point par jour projeté (longueur = horizonDays). */
  bands: ProjectionBand[];
}

const MS_PER_DAY = 86_400_000;

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function addDaysISO(dateISO: string, days: number): string {
  return new Date(Date.parse(`${dateISO}T00:00:00Z`) + days * MS_PER_DAY)
    .toISOString()
    .slice(0, 10);
}

/** PRNG déterministe (mulberry32). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Échantillonneur normal centré réduit (Box-Muller) basé sur un PRNG seedé. */
function makeGaussian(rng: () => number): () => number {
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const v = spare;
      spare = null;
      return v;
    }
    let u = 0;
    let v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    const mag = Math.sqrt(-2 * Math.log(u));
    spare = mag * Math.sin(2 * Math.PI * v);
    return mag * Math.cos(2 * Math.PI * v);
  };
}

/** Quantile par interpolation linéaire sur un tableau trié croissant. */
function quantile(sortedAsc: number[], q: number): number {
  const idx = (sortedAsc.length - 1) * q;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedAsc[lo];
  return sortedAsc[lo] + (sortedAsc[hi] - sortedAsc[lo]) * (idx - lo);
}

/**
 * Estime (drift, volatilité) journaliers à partir des log-rendements historiques.
 * @throws RangeError si la série compte moins de 3 points.
 */
export function estimateParameters(history: PricePoint[]): {
  startPrice: number;
  startDate: string;
  drift: number;
  volatility: number;
} {
  if (!history || history.length < 3) {
    throw new RangeError("Au moins 3 points de prix sont nécessaires à l'estimation.");
  }
  const sorted = [...history].sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
  );

  const logReturns: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1].price;
    const curr = sorted[i].price;
    if (prev > 0 && curr > 0) logReturns.push(Math.log(curr / prev));
  }

  const n = logReturns.length;
  const mean = logReturns.reduce((s, r) => s + r, 0) / n;
  const variance =
    n > 1 ? logReturns.reduce((s, r) => s + (r - mean) ** 2, 0) / (n - 1) : 0;

  return {
    startPrice: sorted[sorted.length - 1].price,
    startDate: sorted[sorted.length - 1].date,
    drift: mean,
    volatility: Math.sqrt(variance),
  };
}

/**
 * Simulation Monte Carlo (GBM) de la trajectoire future et extraction des bandes
 * P10/P50/P90. Reproductible pour une même `seed`.
 */
export function projectMonteCarlo(input: MonteCarloInput): MonteCarloResult {
  const { horizonDays } = input;
  const simulations = input.simulations ?? 1000;
  if (horizonDays <= 0) {
    throw new RangeError("horizonDays doit être strictement positif.");
  }

  const { startPrice, startDate, drift, volatility } = estimateParameters(input.history);

  const rng = mulberry32(input.seed ?? 0x5eed_1234);
  const gaussian = makeGaussian(rng);

  // Pour chaque jour, on collecte les `simulations` prix simulés.
  const columns: number[][] = Array.from({ length: horizonDays }, () => new Array<number>(simulations));

  for (let s = 0; s < simulations; s++) {
    let logPrice = Math.log(startPrice);
    for (let d = 0; d < horizonDays; d++) {
      // Pas GBM : log-rendement ~ Normale(drift, volatilité) (drift empirique
      // déjà net de l'ajustement d'Itô puisqu'estimé sur les log-rendements réels).
      logPrice += drift + volatility * gaussian();
      columns[d][s] = Math.exp(logPrice);
    }
  }

  const bands: ProjectionBand[] = columns.map((col, d) => {
    col.sort((a, b) => a - b);
    return {
      date: addDaysISO(startDate, d + 1),
      p10: round2(quantile(col, 0.1)),
      p50: round2(quantile(col, 0.5)),
      p90: round2(quantile(col, 0.9)),
    };
  });

  return { startPrice, dailyDrift: drift, dailyVolatility: volatility, bands };
}
