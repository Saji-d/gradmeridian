import { describe, expect, it } from "vitest";
import { universities } from "../src/lib/catalog";
import { familyFor } from "../src/lib/family";
import { livingCost, livingCostSources } from "../src/lib/living-costs";

describe("couple living-cost evidence", () => {
  it("links each source to its catalogue scope without ambiguous duplicates", () => {
    const seen = new Set<string>();
    for (const source of livingCostSources) {
      expect(familyFor(source.country)).toBeDefined();
      if (source.university) {
        expect(universities.items.find(({ slug }) => slug === source.university)?.countryCode).toBe(source.country);
      }
      for (const category of Object.keys(source.costs)) {
        const key = [source.country, source.university, category].join("/");
        expect(seen.has(key), key).toBe(false);
        seen.add(key);
      }
    }
  });

  it("uses shared rent once and explains a derived per-person monthly estimate", () => {
    expect(livingCost("SE", "kth-royal-institute-of-technology", "accommodation")).toMatchObject({
      amount: 9200, currency: "SEK", accessedOn: "2026-11-27",
    });
    expect(livingCost("IT", "", "food")).toMatchObject({ amount: 520, currency: "EUR" });
    expect(livingCost("IT", "", "food")?.note).toContain("60 × 2 × 52 ÷ 12");
  });

  it("prefers the chosen university and leaves unsupported costs blank", () => {
    expect(livingCost("IT", "politecnico-di-milano", "food")?.amount).toBe(350);
    expect(livingCost("IT", "another-university", "food")?.amount).toBe(520);
    expect(livingCost("IT", "", "accommodation")).toBeNull();
  });
});
