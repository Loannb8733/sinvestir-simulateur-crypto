import { describe, it, expect } from "vitest";
import { getFixtureSeries } from "@/lib/data/fixtures";
import { runSimulation } from "@/lib/simulation";

describe("runSimulation (pipeline complet)", () => {
  const prices = getFixtureSeries("bitcoin");
  const state = {
    coinId: "bitcoin",
    amount: 100,
    frequency: "monthly" as const,
    from: "2022-01-01",
    to: "2025-12-01",
  };
  const out = runSimulation(state, prices);

  it("renvoie un backtest cohérent", () => {
    expect(out.result.totalInvested).toBeGreaterThan(0);
    expect(out.result.contributionsCount).toBeGreaterThan(0);
  });

  it("construit une série de graphe (historique + projection)", () => {
    expect(out.chartData.length).toBeGreaterThan(10);
    expect(out.chartData.some((p) => p.value != null)).toBe(true); // historique
    expect(out.chartData.some((p) => p.band != null)).toBe(true); // cône Monte Carlo
  });

  it("attache un insight exploitable", () => {
    expect(out.insight.paragraphs.length).toBeGreaterThanOrEqual(3);
    expect(["gain", "loss", "neutral"]).toContain(out.insight.verdict);
  });
});
