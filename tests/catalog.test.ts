import { describe, expect, it } from "vitest";
import {
  countries, format, mocks, programs, resources,
  scholarships, universities, upcomingDeadlines,
} from "../src/lib/catalog";
import { applicationWindow, searchScholarships } from "../src/lib/scholarship-search";
import { scholarshipCatalog } from "../src/lib/scholarship-schema";

describe("verified seed records", () => {
  it("validates catalogues, unique route slugs and program references", () => {
    for (const { items } of [countries, programs, scholarships, universities]) {
      expect(items.length).toBeGreaterThan(0);
      expect(new Set(items.map(({ slug }) => slug)).size).toBe(items.length);
    }
    for (const item of programs.items) {
      expect(universities.items.some(({ slug }) => slug === item.universitySlug)).toBe(true);
    }
    expect(format.modules.map(({ module }) => module).sort()).toEqual(["listening", "reading", "speaking", "writing"]);
    expect(resources.items.length).toBeGreaterThan(0);
    expect(mocks.items.length).toBeGreaterThan(0);
  });

  it("searches across full-text fields and combines verified facets", () => {
    const search = (params: string) =>
      searchScholarships(scholarships.items, new URLSearchParams(params), "2026-11-25");
    expect(search("q=daAd+experien&country=DE&work=Required").items.map(({ slug }) => slug)).toEqual(["daad-epos"]);
    expect(search("q=daad&country=KR").total).toBe(0);
    expect(search("fee=Fee+documented").items.map(({ slug }) => slug)).toEqual(["mbzuai-msc-funding"]);
    expect(search("sort=deadline").items[0].slug).toBe("eth-zurich-esop");
    expect(search("page=999").page).toBe(3);
    expect(search("page=-4").page).toBe(1);
    expect(search("country=GB&funding=full").items.every(({ countryCode, fundingType }) =>
      countryCode === "GB" && fundingType === "full")).toBe(true);
  });

  it("rejects malformed publications and keeps unconfirmed windows explicit", () => {
    expect(scholarshipCatalog.safeParse({ ...scholarships, items: [scholarships.items[0], scholarships.items[0]] }).success).toBe(false);
    const item = (slug: string) => scholarships.items.find((item) => item.slug === slug)!;
    expect(applicationWindow(item("chevening-bangladesh"), "2026-11-25")).toBe("Recorded cycle closed");
    expect(applicationWindow(item("gates-cambridge-international"), "2026-11-25")).toBe("Window unconfirmed");
  });

  it("includes dated deadlines through the selected day and sorts them chronologically", () => {
    const results = upcomingDeadlines("2026-11-30");
    const dates = results.map(({ deadline }) => deadline);
    expect(dates).toContain("2026-11-30");
    expect(dates).toEqual(dates.toSorted());
    expect(dates.every((date) => date >= "2026-11-30")).toBe(true);
    expect(upcomingDeadlines("2100-01-01")).toEqual([]);
  });
});
