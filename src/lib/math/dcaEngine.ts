/**
 * dcaEngine.ts — Moteur de backtest d'investissement crypto (DCA & lump-sum).
 *
 * Cœur de calcul *pur* du simulateur S'investir. À partir d'une série de prix
 * historiques réels et d'un plan d'investissement, il reconstitue ce qu'un
 * investisseur aurait réellement obtenu sur la période (cf. ADR-0003).
 *
 * Principes de conception :
 *  - 100 % pur & déterministe : aucune I/O, aucun fetch, aucune dépendance. La
 *    récupération des prix (API CoinGecko + cache Supabase) est un *autre*
 *    module ; ici, uniquement du calcul → testable au cordeau.
 *  - Fidèle au simulateur source : backtest rétroactif sur prix réels, pas une
 *    projection à taux fixe.
 *  - Robuste aux trous de données : le prix appliqué à un versement est le
 *    dernier cours connu à cette date (recherche dichotomique).
 *
 * Toutes les dates sont des chaînes ISO `YYYY-MM-DD` ; les montants sont en EUR.
 *
 * @module lib/math/dcaEngine
 */

/** Fréquence des versements. `once` = investissement unique (lump-sum). */
export type Frequency = "once" | "daily" | "weekly" | "monthly";

/** Point de prix journalier d'un actif. */
export interface PricePoint {
  /** Date du cours, ISO `YYYY-MM-DD`. */
  date: string;
  /** Prix de clôture de l'actif, en EUR (> 0). */
  price: number;
}

/** Paramètres d'un backtest. */
export interface BacktestInput {
  /** Série de prix historiques (l'ordre n'est pas supposé : triée en interne). */
  prices: PricePoint[];
  /** Montant investi à *chaque* versement, en EUR (> 0). */
  contribution: number;
  /** Fréquence des versements. */
  frequency: Frequency;
  /** Date de début de la période (incluse), ISO `YYYY-MM-DD`. */
  startDate: string;
  /** Date de fin de la période (incluse), ISO `YYYY-MM-DD`. */
  endDate: string;
}

/** Un point de la série temporelle (pour le graphe). */
export interface BacktestPoint {
  /** Date du point, ISO `YYYY-MM-DD`. */
  date: string;
  /** Cumul investi jusqu'à cette date (EUR). */
  invested: number;
  /** Valeur de marché du portefeuille à cette date (EUR). */
  value: number;
  /** Quantité cumulée d'actif détenue (haute précision, non arrondie). */
  units: number;
}

/** Résultat complet d'un backtest. */
export interface BacktestResult {
  /** Série temporelle : un point par cours présent dans la période. */
  timeline: BacktestPoint[];
  /** Montant total investi sur la période (EUR). */
  totalInvested: number;
  /** Valeur finale du portefeuille (EUR). */
  finalValue: number;
  /** Plus/moins-value absolue = finalValue − totalInvested (EUR). */
  absoluteReturn: number;
  /** Plus/moins-value relative = absoluteReturn / totalInvested × 100 (%). */
  percentReturn: number;
  /** Quantité totale d'actif détenue en fin de période. */
  totalUnits: number;
  /** Prix moyen d'achat = totalInvested / totalUnits (EUR/unité). */
  averageEntryPrice: number;
  /** Nombre de versements effectivement réalisés. */
  contributionsCount: number;
}

// ---------------------------------------------------------------------------
// Utilitaires de date (UTC, pour éviter tout décalage de fuseau horaire)
// ---------------------------------------------------------------------------

const MS_PER_DAY = 86_400_000;

/** Convertit une date ISO `YYYY-MM-DD` en timestamp UTC (ms). */
function parseISO(date: string): number {
  const ms = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(ms)) throw new RangeError(`Date ISO invalide : "${date}".`);
  return ms;
}

/** Convertit un timestamp (ms) en date ISO `YYYY-MM-DD`. */
function toISO(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Ajoute `days` jours à une date ISO. */
function addDays(date: string, days: number): string {
  return toISO(parseISO(date) + days * MS_PER_DAY);
}

/**
 * Ajoute `months` mois à une date ISO, avec gestion des mois courts :
 * 31 janvier + 1 mois → 28/29 février (clamp sur le dernier jour du mois).
 */
function addMonths(date: string, months: number): string {
  const d = new Date(parseISO(date));
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDayOfMonth = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate();
  d.setUTCDate(Math.min(day, lastDayOfMonth));
  return toISO(d.getTime());
}

/** Arrondi monétaire à 2 décimales (robuste aux erreurs de flottant). */
function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// ---------------------------------------------------------------------------
// Cœur du moteur
// ---------------------------------------------------------------------------

/**
 * Génère la liste des dates de versement dans `[startDate, endDate]` selon la
 * fréquence. Les dates mensuelles sont ancrées sur `startDate` (pas de dérive).
 *
 * @throws RangeError si `startDate` est postérieure à `endDate`.
 */
export function generateContributionDates(
  startDate: string,
  endDate: string,
  frequency: Frequency,
): string[] {
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  if (start > end) {
    throw new RangeError("startDate doit être antérieure ou égale à endDate.");
  }
  if (frequency === "once") return [startDate];

  const dates: string[] = [];
  if (frequency === "monthly") {
    // Ancrage sur la date de départ : addMonths(start, k) évite toute dérive.
    for (let k = 0; ; k++) {
      const d = addMonths(startDate, k);
      if (parseISO(d) > end) break;
      dates.push(d);
    }
  } else {
    const step = frequency === "weekly" ? 7 : 1;
    for (let d = startDate; parseISO(d) <= end; d = addDays(d, step)) {
      dates.push(d);
    }
  }
  return dates;
}

/**
 * Recherche dichotomique : dernier point de prix dont la date est ≤ `date`.
 * Permet d'appliquer le « dernier cours connu » à un versement, même si la date
 * exacte n'a pas de cotation. `prices` DOIT être trié par date croissante.
 */
function priceOnOrBefore(prices: PricePoint[], date: string): PricePoint | null {
  let lo = 0;
  let hi = prices.length - 1;
  let found: PricePoint | null = null;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (prices[mid].date <= date) {
      found = prices[mid];
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}

/**
 * Exécute le backtest et renvoie la série temporelle + les agrégats.
 *
 * Algorithme :
 *  1. Tri défensif des prix, puis fenêtrage sur `[startDate, endDate]`.
 *  2. Plan de versements → achats effectifs : pour chaque date de versement, on
 *     applique le dernier cours connu ; l'achat est ancré sur la date de ce
 *     cours, ce qui garantit la cohérence entre la timeline et les totaux.
 *  3. Parcours des cours fenêtrés en accumulant les achats au fil de l'eau
 *     (deux pointeurs → complexité linéaire).
 *
 * @throws RangeError sur entrée invalide (montant ≤ 0, série vide, période vide…).
 */
export function runBacktest(input: BacktestInput): BacktestResult {
  const { contribution, frequency, startDate, endDate } = input;

  if (!Number.isFinite(contribution) || contribution <= 0) {
    throw new RangeError("contribution doit être un montant strictement positif.");
  }
  if (!input.prices || input.prices.length === 0) {
    throw new RangeError("La série de prix est vide.");
  }

  // 1. Tri défensif (on ne suppose pas l'ordre d'entrée) + fenêtrage.
  const prices = [...input.prices].sort((a, b) => cmp(a.date, b.date));
  const windowPrices = prices.filter(
    (p) => p.date >= startDate && p.date <= endDate,
  );
  if (windowPrices.length === 0) {
    throw new RangeError("Aucun prix disponible dans la période demandée.");
  }

  // 2. Versements → achats effectifs (prix = dernier cours connu à la date).
  const buys = generateContributionDates(startDate, endDate, frequency)
    .map((d) => {
      const pp = priceOnOrBefore(prices, d);
      if (!pp || pp.price <= 0) return null;
      return { date: pp.date, units: contribution / pp.price };
    })
    .filter((b): b is { date: string; units: number } => b !== null)
    .sort((a, b) => cmp(a.date, b.date));

  // 3. Série temporelle (deux pointeurs : prix fenêtrés × achats).
  let cursor = 0;
  let cumulativeUnits = 0;
  let cumulativeInvested = 0;
  const timeline: BacktestPoint[] = windowPrices.map((point) => {
    while (cursor < buys.length && buys[cursor].date <= point.date) {
      cumulativeUnits += buys[cursor].units;
      cumulativeInvested += contribution;
      cursor += 1;
    }
    return {
      date: point.date,
      invested: round2(cumulativeInvested),
      value: round2(cumulativeUnits * point.price),
      units: cumulativeUnits,
    };
  });

  // Filet de sécurité : intègre d'éventuels achats résolus après le dernier
  // cours fenêtré (cas limite), pour que les totaux restent exacts.
  while (cursor < buys.length) {
    cumulativeUnits += buys[cursor].units;
    cumulativeInvested += contribution;
    cursor += 1;
  }

  // 4. Agrégats finaux.
  const finalPrice = windowPrices[windowPrices.length - 1].price;
  const totalUnits = cumulativeUnits;
  const totalInvested = cumulativeInvested;
  const finalValue = totalUnits * finalPrice;
  const absoluteReturn = finalValue - totalInvested;

  return {
    timeline,
    totalInvested: round2(totalInvested),
    finalValue: round2(finalValue),
    absoluteReturn: round2(absoluteReturn),
    percentReturn: totalInvested > 0 ? round2((absoluteReturn / totalInvested) * 100) : 0,
    totalUnits,
    averageEntryPrice: totalUnits > 0 ? round2(totalInvested / totalUnits) : 0,
    contributionsCount: buys.length,
  };
}

/** Comparateur lexicographique stable pour dates ISO (triables en l'état). */
function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
