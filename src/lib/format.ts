/** Formatters FR (EUR, %, dates) — utilisés par l'UI et le moteur d'insight. */

const eur0 = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const eur2 = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 2,
});
const eur6 = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 6,
});
const eurCompact = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Montant EUR : sans décimales au-delà de 1000 €, sinon 2 décimales. */
export function formatEUR(n: number): string {
  return (Math.abs(n) >= 1000 ? eur0 : eur2).format(n);
}

/** Prix unitaire : 2 décimales (≥ 1 €) ou jusqu'à 6 (micro-prix). */
export function formatPrice(n: number): string {
  return (n >= 1 ? eur2 : eur6).format(n);
}

/** EUR compact pour les axes de graphe (ex. « 12,3 k € »). */
export function formatCompactEUR(n: number): string {
  return eurCompact.format(n);
}

/** Pourcentage FR (virgule décimale). */
export function formatPct(n: number, dp = 1): string {
  return `${n.toFixed(dp).replace(".", ",")} %`;
}

/** EUR signé (+ / −). */
export function formatSignedEUR(n: number): string {
  const sign = n > 0 ? "+" : n < 0 ? "−" : "";
  return `${sign}${formatEUR(Math.abs(n))}`;
}

/** Pourcentage signé (+ / −). */
export function formatSignedPct(n: number, dp = 1): string {
  const sign = n > 0 ? "+" : n < 0 ? "−" : "";
  return `${sign}${Math.abs(n).toFixed(dp).replace(".", ",")} %`;
}
