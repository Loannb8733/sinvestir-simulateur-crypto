/**
 * État de simulation sérialisable → URL partageable + code d'embed (Coup n°4).
 *
 * @module lib/share
 */
import type { Frequency } from "@/lib/math/dcaEngine";
import { getCoin } from "@/lib/data/coins";

export interface SimState {
  coinId: string;
  /** Montant par versement, en EUR. */
  amount: number;
  frequency: Frequency;
  /** Date de début ISO `YYYY-MM-DD`. */
  from: string;
  /** Date de fin ISO `YYYY-MM-DD`. */
  to: string;
}

export const DEFAULT_STATE: SimState = {
  coinId: "bitcoin",
  amount: 100,
  frequency: "monthly",
  from: "2022-01-01",
  to: "2026-06-01",
};

const FREQUENCIES: Frequency[] = ["once", "daily", "weekly", "monthly"];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/** Encode l'état en query string compacte. */
export function encodeState(s: SimState): URLSearchParams {
  return new URLSearchParams({
    coin: s.coinId,
    amount: String(s.amount),
    freq: s.frequency,
    from: s.from,
    to: s.to,
  });
}

/** Décode l'état depuis des query params, en repliant sur les valeurs par défaut. */
export function decodeState(
  params: Record<string, string | string[] | undefined> | URLSearchParams,
): SimState {
  const get = (k: string): string | undefined =>
    params instanceof URLSearchParams ? params.get(k) ?? undefined : first(params[k]);

  const coinRaw = (get("coin") ?? DEFAULT_STATE.coinId).toLowerCase();
  const coinId = getCoin(coinRaw) ? coinRaw : DEFAULT_STATE.coinId;

  const amountRaw = Number(get("amount"));
  const amount = Number.isFinite(amountRaw) && amountRaw > 0 ? amountRaw : DEFAULT_STATE.amount;

  const freqRaw = get("freq") as Frequency | undefined;
  const frequency =
    freqRaw && FREQUENCIES.includes(freqRaw) ? freqRaw : DEFAULT_STATE.frequency;

  const fromRaw = get("from");
  const toRaw = get("to");
  let from = fromRaw && ISO_DATE.test(fromRaw) ? fromRaw : DEFAULT_STATE.from;
  let to = toRaw && ISO_DATE.test(toRaw) ? toRaw : DEFAULT_STATE.to;
  if (from > to) [from, to] = [to, from];

  return { coinId, amount, frequency, from, to };
}

/** URL partageable absolue. */
export function buildShareUrl(origin: string, s: SimState): string {
  return `${origin}/?${encodeState(s).toString()}`;
}

/** Snippet `<iframe>` prêt à coller (Coup n°4 : intégrable proprement). */
export function buildEmbedCode(origin: string, s: SimState): string {
  const url = `${origin}/embed?${encodeState(s).toString()}`;
  return `<iframe src="${url}" width="100%" height="760" style="border:0;border-radius:16px;overflow:hidden" title="Simulateur Crypto S'investir" loading="lazy"></iframe>`;
}
