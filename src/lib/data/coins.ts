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
  { id: "solana", symbol: "SOL", name: "Solana" },
  { id: "binancecoin", symbol: "BNB", name: "BNB" },
  { id: "ripple", symbol: "XRP", name: "XRP" },
  { id: "cardano", symbol: "ADA", name: "Cardano" },
  { id: "dogecoin", symbol: "DOGE", name: "Dogecoin" },
  { id: "polkadot", symbol: "DOT", name: "Polkadot" },
  { id: "chainlink", symbol: "LINK", name: "Chainlink" },
  { id: "litecoin", symbol: "LTC", name: "Litecoin" },
  { id: "avalanche-2", symbol: "AVAX", name: "Avalanche" },
  { id: "tron", symbol: "TRX", name: "TRON" },
  { id: "stellar", symbol: "XLM", name: "Stellar" },
  { id: "uniswap", symbol: "UNI", name: "Uniswap" },
  { id: "cosmos", symbol: "ATOM", name: "Cosmos" },
];

export function getCoin(id: string): Coin | undefined {
  return COINS.find((c) => c.id === id.toLowerCase());
}

export function coinLabel(id: string): string {
  const c = getCoin(id);
  return c ? `${c.name} (${c.symbol})` : id;
}
