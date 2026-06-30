/**
 * priceService — récupération résiliente des prix historiques (cf. ADR-0006).
 *
 * Stratégie de dégradation gracieuse, dans l'ordre :
 *   1. Cache in-memory (TTL 1 h)
 *   2. Supabase (`price_history`) — si configuré
 *   3. CoinGecko API — puis write-through Supabase + in-memory
 *   4. Fixtures locales (BTC/ETH) — filet de sécurité hors-ligne
 *
 * Chaque niveau est encapsulé : une erreur fait *dégrader*, jamais échouer.
 *
 * @module lib/services/priceService
 */
import type { PricePoint } from "@/lib/math/dcaEngine";
import { getSupabaseClient } from "@/lib/supabase";
import { getFixtureSeries } from "@/lib/data/fixtures";

export type PriceSource = "supabase" | "coingecko" | "fixtures" | "memory";

export interface PriceQuery {
  coinId: string;
  /** Borne basse ISO `YYYY-MM-DD` (incluse). */
  from: string;
  /** Borne haute ISO `YYYY-MM-DD` (incluse). */
  to: string;
}

export interface PriceSeries {
  coinId: string;
  source: PriceSource;
  prices: PricePoint[];
}

const MEMORY_TTL_MS = 60 * 60 * 1000; // 1 h
const memory = new Map<string, { at: number; source: PriceSource; prices: PricePoint[] }>();

function memKey(q: PriceQuery): string {
  return `${q.coinId.toLowerCase()}:${q.from}:${q.to}`;
}

function unix(dateISO: string): number {
  return Math.floor(Date.parse(`${dateISO}T00:00:00Z`) / 1000);
}

function byDateAsc(a: PricePoint, b: PricePoint): number {
  return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Le cache couvre-t-il la période demandée (tolérance de 3 jours sur la fin) ? */
function covers(prices: PricePoint[], from: string, to: string): boolean {
  if (prices.length === 0) return false;
  const first = prices[0].date;
  const last = prices[prices.length - 1].date;
  const toMinus3 = new Date(Date.parse(`${to}T00:00:00Z`) - 3 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  return first <= from && last >= toMinus3;
}

// --- Niveau 2 : Supabase --------------------------------------------------

async function fromSupabase(q: PriceQuery): Promise<PricePoint[] | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;
  try {
    // PostgREST plafonne le nombre de lignes par requête (≈1000) → on pagine,
    // sinon les longues plages (plusieurs années) seraient tronquées et le cache
    // silencieusement ignoré.
    const PAGE = 1000;
    const prices: PricePoint[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const { data, error } = await sb
        .from("price_history")
        .select("date, price")
        .eq("coin_id", q.coinId.toLowerCase())
        .eq("currency", "eur")
        .gte("date", q.from)
        .lte("date", q.to)
        .order("date", { ascending: true })
        .range(offset, offset + PAGE - 1);
      if (error || !data) {
        return offset > 0 && covers(prices, q.from, q.to) ? prices : null;
      }
      for (const r of data as Array<{ date: string; price: number | string }>) {
        prices.push({ date: r.date, price: Number(r.price) });
      }
      if (data.length < PAGE) break;
    }
    return covers(prices, q.from, q.to) ? prices : null;
  } catch {
    return null;
  }
}

async function writeThroughSupabase(coinId: string, prices: PricePoint[]): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb || prices.length === 0) return;
  try {
    const rows = prices.map((p) => ({
      coin_id: coinId.toLowerCase(),
      date: p.date,
      price: p.price,
      currency: "eur",
    }));
    await sb.from("price_history").upsert(rows, { onConflict: "coin_id,date,currency" });
  } catch {
    /* best-effort : on n'échoue jamais sur le cache d'écriture. */
  }
}

// --- Niveau 3 : CoinGecko -------------------------------------------------

async function fromCoinGecko(q: PriceQuery): Promise<PricePoint[] | null> {
  try {
    const url = new URL(
      `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(q.coinId)}/market_chart/range`,
    );
    url.searchParams.set("vs_currency", "eur");
    url.searchParams.set("from", String(unix(q.from)));
    url.searchParams.set("to", String(unix(q.to) + 86_400)); // inclure le jour de fin

    const headers: Record<string, string> = { accept: "application/json" };
    const apiKey = process.env.COINGECKO_API_KEY;
    if (apiKey) headers["x-cg-demo-api-key"] = apiKey;

    const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;

    const json = (await res.json()) as { prices?: [number, number][] };
    if (!json.prices || json.prices.length === 0) return null;

    // Dédoublonnage journalier : dernier prix connu par jour.
    const byDate = new Map<string, number>();
    for (const [ms, price] of json.prices) {
      byDate.set(new Date(ms).toISOString().slice(0, 10), price);
    }
    return [...byDate.entries()]
      .map(([date, price]) => ({ date, price: round2(price) }))
      .sort(byDateAsc);
  } catch {
    return null;
  }
}

// --- Orchestration --------------------------------------------------------

/**
 * Récupère la série de prix la plus fiable disponible, en dégradant proprement.
 * Ne lève jamais : renvoie au pire une série issue des fixtures (éventuellement vide
 * si l'actif est inconnu des fixtures).
 */
export async function getPriceHistory(q: PriceQuery): Promise<PriceSeries> {
  const key = memKey(q);

  // 1. Cache in-memory
  const hit = memory.get(key);
  if (hit && Date.now() - hit.at < MEMORY_TTL_MS) {
    return { coinId: q.coinId, source: "memory", prices: hit.prices };
  }

  // 2. Supabase
  const sb = await fromSupabase(q);
  if (sb && sb.length > 0) {
    memory.set(key, { at: Date.now(), source: "supabase", prices: sb });
    return { coinId: q.coinId, source: "supabase", prices: sb };
  }

  // 3. CoinGecko (+ write-through)
  const cg = await fromCoinGecko(q);
  if (cg && cg.length > 0) {
    void writeThroughSupabase(q.coinId, cg);
    memory.set(key, { at: Date.now(), source: "coingecko", prices: cg });
    return { coinId: q.coinId, source: "coingecko", prices: cg };
  }

  // 4. Fixtures locales
  const fx = getFixtureSeries(q.coinId).filter((p) => p.date >= q.from && p.date <= q.to);
  memory.set(key, { at: Date.now(), source: "fixtures", prices: fx });
  return { coinId: q.coinId, source: "fixtures", prices: fx };
}
