import { describe, it, expect } from "vitest";
import { projectMonteCarlo, estimateParameters } from "../monteCarlo";
import type { PricePoint } from "../dcaEngine";

/** Génère une série géométrique : prix_t = base × (1 + r)^t. */
function geometricSeries(base: number, dailyRate: number, days: number): PricePoint[] {
  const out: PricePoint[] = [];
  let price = base;
  const start = Date.parse("2024-01-01T00:00:00Z");
  for (let i = 0; i < days; i++) {
    out.push({
      date: new Date(start + i * 86_400_000).toISOString().slice(0, 10),
      price: Math.round(price * 100) / 100,
    });
    price *= 1 + dailyRate;
  }
  return out;
}

describe("estimateParameters", () => {
  it("exige au moins 3 points", () => {
    expect(() =>
      estimateParameters([
        { date: "2024-01-01", price: 100 },
        { date: "2024-01-02", price: 110 },
      ]),
    ).toThrow(RangeError);
  });

  it("estime un drift ~0 et une volatilité ~0 sur une série plate", () => {
    const flat: PricePoint[] = Array.from({ length: 30 }, (_, i) => ({
      date: new Date(Date.parse("2024-01-01T00:00:00Z") + i * 86_400_000)
        .toISOString()
        .slice(0, 10),
      price: 100,
    }));
    const { drift, volatility, startPrice } = estimateParameters(flat);
    expect(drift).toBeCloseTo(0, 12);
    expect(volatility).toBeCloseTo(0, 12);
    expect(startPrice).toBe(100);
  });

  it("estime un drift positif sur une série croissante", () => {
    const { drift } = estimateParameters(geometricSeries(100, 0.01, 60));
    expect(drift).toBeGreaterThan(0);
  });
});

describe("projectMonteCarlo", () => {
  const history = geometricSeries(20000, 0.002, 120);

  it("produit horizonDays bandes, démarrant au dernier prix connu", () => {
    const r = projectMonteCarlo({ history, horizonDays: 90, simulations: 500, seed: 42 });
    expect(r.bands).toHaveLength(90);
    expect(r.startPrice).toBe(history.at(-1)!.price);
  });

  it("respecte l'ordre P10 ≤ P50 ≤ P90 chaque jour", () => {
    const r = projectMonteCarlo({ history, horizonDays: 120, simulations: 800, seed: 7 });
    for (const b of r.bands) {
      expect(b.p10).toBeLessThanOrEqual(b.p50);
      expect(b.p50).toBeLessThanOrEqual(b.p90);
    }
  });

  it("est déterministe pour une même graine", () => {
    const a = projectMonteCarlo({ history, horizonDays: 30, simulations: 300, seed: 123 });
    const b = projectMonteCarlo({ history, horizonDays: 30, simulations: 300, seed: 123 });
    expect(a.bands).toEqual(b.bands);
  });

  it("dégénère en trajectoire plate quand la volatilité est nulle (série plate)", () => {
    const flat: PricePoint[] = Array.from({ length: 30 }, (_, i) => ({
      date: new Date(Date.parse("2024-01-01T00:00:00Z") + i * 86_400_000)
        .toISOString()
        .slice(0, 10),
      price: 100,
    }));
    const r = projectMonteCarlo({ history: flat, horizonDays: 10, simulations: 100, seed: 1 });
    for (const b of r.bands) {
      expect(b.p10).toBeCloseTo(100, 6);
      expect(b.p50).toBeCloseTo(100, 6);
      expect(b.p90).toBeCloseTo(100, 6);
    }
  });

  it("projette une médiane haussière quand le drift est positif", () => {
    const r = projectMonteCarlo({ history, horizonDays: 100, simulations: 1000, seed: 99 });
    expect(r.bands.at(-1)!.p50).toBeGreaterThan(r.startPrice);
  });
});
