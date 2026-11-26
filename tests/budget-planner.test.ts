import { describe, expect, it } from "vitest";
import { calculateBudget, type BudgetLine } from "../src/lib/budget-planner";
import { convertToBdt, currencySourceNames, deriveBdtRates } from "../src/lib/currency-rates";

const rates = { USD: 100, EUR: 125, BDT: 1 };
const amount = (id: string, value: number, currency = "USD", period: BudgetLine["period"] = "one-time"): BudgetLine => ({
  id, label: id, amount: value, currency, period, sourceUrl: null, checkedOn: null,
});

describe("BDT conversion and two-person funding-gap totals", () => {
  it("derives BDT per original currency unit from dated Treasury units-per-USD rows", () => {
    const rows = Object.entries(currencySourceNames).filter(([code]) => code !== "USD")
      .map(([code, country_currency_desc]) => ({
        country_currency_desc,
        record_date: "2026-09-30",
        exchange_rate: code === "BDT" ? "125" : code === "EUR" ? "0.8" : "1",
      }));
    const result = deriveBdtRates(rows, new Date("2026-11-27T00:00:00Z"));
    expect(result?.USD).toBe(125);
    expect(result?.EUR).toBe(156.25);
    expect(result?.BDT).toBe(1);
    expect(convertToBdt(10, "EUR", result ?? {})).toBe(1562.5);
    expect(convertToBdt(10, "XXX", result ?? {})).toBeNull();
    expect(convertToBdt(Number.MAX_VALUE, "USD", { USD: 2 })).toBeNull();
    expect(deriveBdtRates(rows.filter(({ country_currency_desc }) => country_currency_desc !== "Bangladesh-Taka"),
      new Date("2026-11-27T00:00:00Z"))).toBeNull();
  });

  it("normalizes one-off, monthly, yearly and programme totals without counting proof of funds", () => {
    const estimate = calculateBudget([
      amount("application", 50),
      amount("travel", 500),
      { ...amount("tuition", 6000, "USD", "program-total"), coveragePercent: 50 },
      amount("housing", 100, "USD", "monthly"),
      amount("insurance", 1200, "USD", "yearly"),
    ], [
      amount("stipend", 500, "USD", "monthly"),
      amount("family allowance", 100, "USD", "yearly"),
    ], 12, rates);
    expect(estimate).toMatchObject({
      complete: true, expensesBdt: 595_000, fundingBdt: 610_000, gapBdt: -15_000, missing: [],
    });
  });

  it("never turns unknown amounts, duration, coverage, confirmation or exchange rates into zero", () => {
    const estimate = calculateBudget([
      { ...amount("travel", 100), currency: "XYZ" },
      { ...amount("tuition", 100, "USD", "program-total"), coveragePercent: null },
      { ...amount("insurance", 10, "USD", "monthly"), amount: null },
    ], [
      { ...amount("family allowance", 25), confirmed: false },
    ], null, rates);
    expect(estimate.complete).toBe(false);
    expect(estimate.gapBdt).toBeNull();
    expect(estimate.missing).toEqual(expect.arrayContaining([
      "travel: no current BDT rate for XYZ",
      "tuition: scholarship coverage is not verified",
      "insurance: amount not verified",
      "family allowance: confirm this amount applies before counting it",
    ]));
    expect(calculateBudget([amount("monthly cost", 10, "USD", "monthly")], [], null, rates).missing)
      .toContain("monthly cost: enter the study duration in months");
  });

  it("keeps an overflowing sum incomplete instead of displaying an infinite funding gap", () => {
    const estimate = calculateBudget([
      amount("first cost", Number.MAX_VALUE, "USD"),
      amount("second cost", Number.MAX_VALUE, "USD"),
    ], [], null, { USD: 1 });
    expect(estimate.complete).toBe(false);
    expect(estimate.gapBdt).toBeNull();
    expect(estimate.missing).toContain("second cost: estimate exceeds the supported numeric range");
  });
});
