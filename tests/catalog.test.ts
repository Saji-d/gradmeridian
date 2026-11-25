import { describe, expect, it } from "vitest";
import {
  countries, filterScholarships, format, mocks, programs, resources,
  scholarships, universities, upcomingDeadlines,
} from "../src/lib/catalog";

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

  it("combines text and country filters while including all destinations by default", () => {
    expect(filterScholarships("", "", "")).toEqual(scholarships.items);
    expect(filterScholarships("daAd", "DE", "").some(({ slug }) => slug === "daad-epos")).toBe(true);
    expect(filterScholarships("daad", "KR", "")).toEqual([]);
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
