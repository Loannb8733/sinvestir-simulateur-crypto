import { describe, it, expect } from "vitest";
import { runBacktest, type PricePoint } from "@/lib/math/dcaEngine";
import { generateInsight } from "@/lib/services/insightService";

/** Série journalière géométrique (tendance haussière). */
function series(base: number, dailyRate: number, days: number): PricePoint[] {
  const out: PricePoint[] = [];
  let p = base;
  const start = Date.parse("2022-01-01T00:00:00Z");
  for (let i = 0; i < days; i++) {
    out.push({ date: new Date(start + i * 86_400_000).toISOString().slice(0, 10), price: Math.round(p * 100) / 100 });
    p *= 1 + dailyRate;
  }
  return out;
}

describe("generateInsight", () => {
  const prices = series(20000, 0.002, 400);
  const input = {
    prices,
    contribution: 100,
    frequency: "monthly" as const,
    startDate: prices[0].date,
    endDate: prices.at(-1)!.date,
  };
  const result = runBacktest(input);
  const insight = generateInsight({ coinLabel: "Bitcoin (BTC)", prices, input, result });

  it("classe correctement un gain et titre avec l'actif", () => {
    expect(insight.verdict).toBe("gain");
    expect(insight.headline).toContain("Bitcoin (BTC)");
  });

  it("produit une analyse multi-paragraphes avec disclaimer", () => {
    expect(insight.paragraphs.length).toBeGreaterThanOrEqual(3);
    expect(insight.disclaimer.length).toBeGreaterThan(0);
  });

  it("compare DCA vs lump-sum en mode récurrent", () => {
    expect(insight.stats.dcaVsLump).toBeDefined();
    expect(insight.stats.annualVolPct).toBeGreaterThanOrEqual(0);
    expect(insight.stats.maxDrawdownPct).toBeGreaterThanOrEqual(0);
  });
});
