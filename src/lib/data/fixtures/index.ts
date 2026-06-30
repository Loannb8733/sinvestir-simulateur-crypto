/**
 * Fixtures locales — filet de sécurité hors-ligne (cf. ADR-0006).
 *
 * ⚠️ Données APPROXIMATIVES : ancres mensuelles indicatives, étendues en série
 * journalière par interpolation + bruit déterministe. Servent UNIQUEMENT au mode
 * dégradé (Supabase/CoinGecko indisponibles). La vérité vient des sources réelles.
 *
 * @module lib/data/fixtures
 */
import type { PricePoint } from "@/lib/math/dcaEngine";
import { BTC_EUR_MONTHLY } from "./btc";
import { ETH_EUR_MONTHLY } from "./eth";

/** Ancre mensuelle : [`YYYY-MM`, prix de clôture EUR approximatif]. */
export type MonthlyAnchor = [yearMonth: string, price: number];

const MS_PER_DAY = 86_400_000;

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Bruit déterministe borné (~±3 %) dérivé de la date → volatilité réaliste pour
 * le mode dégradé, tout en restant 100 % reproductible (pas de Math.random).
 */
function deterministicNoise(date: string): number {
  let h = 2166136261;
  for (let i = 0; i < date.length; i++) {
    h ^= date.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const u = ((h >>> 0) % 100_000) / 100_000; // [0, 1)
  return (u - 0.5) * 0.06; // [-0.03, 0.03]
}

/**
 * Étend des ancres mensuelles en série journalière (interpolation linéaire de la
 * tendance entre deux ancres + léger bruit déterministe autour de la tendance).
 */
export function expandMonthlyToDaily(anchors: MonthlyAnchor[]): PricePoint[] {
  const points: PricePoint[] = [];
  for (let i = 0; i < anchors.length - 1; i++) {
    const [ym0, p0] = anchors[i];
    const [ym1, p1] = anchors[i + 1];
    const startMs = Date.parse(`${ym0}-01T00:00:00Z`);
    const endMs = Date.parse(`${ym1}-01T00:00:00Z`);
    const days = Math.round((endMs - startMs) / MS_PER_DAY);
    for (let d = 0; d < days; d++) {
      const t = d / days;
      const trend = p0 + (p1 - p0) * t;
      const date = new Date(startMs + d * MS_PER_DAY).toISOString().slice(0, 10);
      points.push({ date, price: round2(trend * (1 + deterministicNoise(date))) });
    }
  }
  const [lastYm, lastPrice] = anchors[anchors.length - 1];
  points.push({ date: `${lastYm}-01`, price: lastPrice });
  return points;
}

/** Identifiants normalisés → table d'ancres. */
const FIXTURES: Record<string, MonthlyAnchor[]> = {
  bitcoin: BTC_EUR_MONTHLY,
  btc: BTC_EUR_MONTHLY,
  ethereum: ETH_EUR_MONTHLY,
  eth: ETH_EUR_MONTHLY,
};

/** Indique si une fixture existe pour cet actif. */
export function hasFixture(coinId: string): boolean {
  return coinId.toLowerCase() in FIXTURES;
}

/**
 * Série journalière de secours pour un actif (vide si aucune fixture connue).
 * Le résultat est mémoïsé (l'expansion est déterministe).
 */
const cache = new Map<string, PricePoint[]>();
export function getFixtureSeries(coinId: string): PricePoint[] {
  const key = coinId.toLowerCase();
  const anchors = FIXTURES[key];
  if (!anchors) return [];
  const cached = cache.get(key);
  if (cached) return cached;
  const series = expandMonthlyToDaily(anchors);
  cache.set(key, series);
  return series;
}
