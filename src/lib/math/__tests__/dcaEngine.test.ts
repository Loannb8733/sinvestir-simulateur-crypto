import { describe, it, expect } from "vitest";
import {
  runBacktest,
  generateContributionDates,
  type PricePoint,
} from "../dcaEngine";

describe("runBacktest — lump-sum (once)", () => {
  it("calcule un investissement unique sur un actif qui double (×2)", () => {
    const prices: PricePoint[] = [
      { date: "2020-01-01", price: 100 },
      { date: "2020-12-31", price: 200 },
    ];
    const r = runBacktest({
      prices,
      contribution: 1000,
      frequency: "once",
      startDate: "2020-01-01",
      endDate: "2020-12-31",
    });

    expect(r.contributionsCount).toBe(1);
    expect(r.totalInvested).toBe(1000);
    expect(r.totalUnits).toBeCloseTo(10, 10); // 1000 € / 100 € = 10 unités
    expect(r.finalValue).toBe(2000); // 10 × 200 €
    expect(r.absoluteReturn).toBe(1000);
    expect(r.percentReturn).toBe(100);
    expect(r.averageEntryPrice).toBe(100);
    expect(r.timeline).toHaveLength(2);
    expect(r.timeline[0].value).toBe(1000);
    expect(r.timeline[1].value).toBe(2000);
  });
});

describe("runBacktest — DCA mensuel (accumulation de fractions)", () => {
  it("accumule correctement les fractions sur 12 versements à prix variables", () => {
    const prices: PricePoint[] = [
      { date: "2021-01-01", price: 100 },
      { date: "2021-02-01", price: 125 },
      { date: "2021-03-01", price: 80 },
      { date: "2021-04-01", price: 200 },
      { date: "2021-05-01", price: 50 },
      { date: "2021-06-01", price: 160 },
      { date: "2021-07-01", price: 400 },
      { date: "2021-08-01", price: 250 },
      { date: "2021-09-01", price: 320 },
      { date: "2021-10-01", price: 100 },
      { date: "2021-11-01", price: 500 },
      { date: "2021-12-01", price: 600 },
    ];
    const contribution = 100;
    const r = runBacktest({
      prices,
      contribution,
      frequency: "monthly",
      startDate: "2021-01-01",
      endDate: "2021-12-01",
    });

    // Référence indépendante : Σ (montant / prix_du_mois).
    const expectedUnits = prices.reduce(
      (sum, p) => sum + contribution / p.price,
      0,
    );
    const finalPrice = 600;
    const expectedFinalValue = expectedUnits * finalPrice;

    expect(r.contributionsCount).toBe(12);
    expect(r.totalInvested).toBe(1200);
    expect(r.totalUnits).toBeCloseTo(expectedUnits, 10);
    expect(r.finalValue).toBeCloseTo(expectedFinalValue, 2);
    expect(r.timeline).toHaveLength(12);
    // Cohérence interne : le dernier point de la courbe == agrégats finaux.
    expect(r.timeline.at(-1)!.value).toBe(r.finalValue);
    expect(r.timeline.at(-1)!.invested).toBe(r.totalInvested);
  });
});

describe("runBacktest — robustesse « dernier cours connu »", () => {
  it("applique le dernier prix coté quand la date de versement n'a pas de cotation", () => {
    const prices: PricePoint[] = [
      { date: "2021-03-01", price: 100 },
      { date: "2021-03-15", price: 150 },
    ];
    // Versement unique le 10 mars (non coté) → doit retomber sur le cours du 1er mars (100 €).
    const r = runBacktest({
      prices,
      contribution: 1000,
      frequency: "once",
      startDate: "2021-03-10",
      endDate: "2021-03-15",
    });

    expect(r.totalUnits).toBeCloseTo(10, 10); // 1000 € / 100 €
    expect(r.finalValue).toBe(1500); // 10 × 150 €
    expect(r.percentReturn).toBe(50);
  });
});

describe("runBacktest — cas aux limites (RangeError)", () => {
  const base = {
    contribution: 100,
    frequency: "once" as const,
    startDate: "2021-01-01",
    endDate: "2021-12-31",
  };

  it("rejette une série de prix vide", () => {
    expect(() => runBacktest({ ...base, prices: [] })).toThrow(RangeError);
  });

  it("rejette un montant nul ou négatif", () => {
    const prices: PricePoint[] = [{ date: "2021-01-01", price: 100 }];
    expect(() => runBacktest({ ...base, prices, contribution: 0 })).toThrow(
      RangeError,
    );
    expect(() => runBacktest({ ...base, prices, contribution: -50 })).toThrow(
      RangeError,
    );
  });

  it("rejette une période sans aucun cours disponible", () => {
    const prices: PricePoint[] = [{ date: "2019-01-01", price: 100 }];
    expect(() => runBacktest({ ...base, prices })).toThrow(RangeError);
  });
});

describe("generateContributionDates — calendrier des versements", () => {
  it("« once » ne renvoie que la date de début", () => {
    expect(generateContributionDates("2021-06-15", "2021-12-31", "once")).toEqual(
      ["2021-06-15"],
    );
  });

  it("« monthly » est ancré sur le jour de départ et clamp les mois courts", () => {
    // 31 janv → 28 févr (clamp) → 31 mars → 30 avr, sans dérive cumulative.
    expect(
      generateContributionDates("2021-01-31", "2021-04-30", "monthly"),
    ).toEqual(["2021-01-31", "2021-02-28", "2021-03-31", "2021-04-30"]);
  });

  it("« weekly » avance de 7 jours", () => {
    expect(
      generateContributionDates("2021-01-01", "2021-01-22", "weekly"),
    ).toEqual(["2021-01-01", "2021-01-08", "2021-01-15", "2021-01-22"]);
  });

  it("rejette startDate > endDate", () => {
    expect(() =>
      generateContributionDates("2021-12-31", "2021-01-01", "monthly"),
    ).toThrow(RangeError);
  });
});
