/** Catalogue des cryptos proposées (ids CoinGecko). Top marché. */
export interface Coin {
  /** Identifiant CoinGecko (ex. "bitcoin"). */
  id: string;
  /** Ticker (ex. "BTC"). */
  symbol: string;
  /** Nom affiché. */
  name: string;
  /** True si une fixture locale existe (démo fonctionnelle hors-ligne). */
  hasFixture?: boolean;
}

export const COINS: Coin[] = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin", hasFixture: true },
  { id: "ethereum", symbol: "ETH", name: "Ethereum", hasFixture: true },
  // Périmètre volontairement limité à BTC/ETH : seuls actifs avec un historique
  // multi-années garanti (cache Supabase). L'archi supporte toute crypto dès qu'une
  // source de prix profonde est branchée (CoinGecko payant, Binance, CryptoCompare…).
];

export function getCoin(id: string): Coin | undefined {
  return COINS.find((c) => c.id === id.toLowerCase());
}

export function coinLabel(id: string): string {
  const c = getCoin(id);
  return c ? `${c.name} (${c.symbol})` : id;
}
