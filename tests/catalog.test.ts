import { describe, expect, it } from "vitest";
import {
  countries, format, mocks, programs, resources,
  scholarships, universities, upcomingDeadlines,
} from "../src/lib/catalog";
import { applicationWindow } from "../src/lib/deadline";
import { searchScholarships } from "../src/lib/scholarship-search";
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
      searchScholarships(scholarships.items, new URLSearchParams(params), new Date("2026-11-25T06:00:00Z"));
    expect(search("q=daAd+experien&country=DE&work=Required").items.map(({ slug }) => slug)).toEqual(["daad-epos"]);
    expect(search("q=daad&country=KR").total).toBe(0);
    expect(search("noappfee=none").items.map(({ slug }) => slug)).toContain("kaust-fellowship");
    expect(search("sort=deadline").items[0].slug).toBe("eth-zurich-esop");
    expect(search("page=999").page).toBe(Math.ceil(scholarships.items.length / 8));
    expect(search("page=-4").page).toBe(1);
    expect(search("country=GB&funding=full").items.every(({ countryCode, fundingType }) =>
      countryCode === "GB" && fundingType === "full")).toBe(true);
    expect(search("q=EDISS+software&country=EU").items.map(({ slug }) => slug)).toContain("ediss-erasmus-mundus-scholarship-2027");
    expect(search("page=999").items.length).toBeGreaterThan(0);
    expect(search("country=IT&funding=partial").items.map(({ slug }) => slug)).toContain("polimi-platinum-scholarship-2027");
  });

  it("rejects malformed publications and keeps unconfirmed windows explicit", () => {
    const ediss = scholarships.items.find(({ slug }) => slug === "ediss-erasmus-mundus-scholarship-2027")!;
    expect(scholarshipCatalog.safeParse({ ...scholarships, items: [ediss, ediss] }).success).toBe(false);
    const item = (slug: string) => scholarships.items.find((item) => item.slug === slug)!;
    expect(applicationWindow(item("chevening-bangladesh"), new Date("2026-11-25T06:00:00Z"))).toBe("Recorded cycle closed");
    expect(applicationWindow(item("gates-cambridge-international"), new Date("2026-11-25T06:00:00Z"))).toBe("Window unconfirmed");
    expect(item("ediss-erasmus-mundus-scholarship-2027").bangladeshEligibility).toBe("eligible");
    expect(item("ediss-erasmus-mundus-scholarship-2027").cycle?.closes).toBe("2027-01-12");
    expect(item("dsu-toscana-university-of-pisa-2026").cycle?.confirmedClosed).toBe(true);
  });

  it("includes dated deadlines through the selected day and sorts them chronologically", () => {
    const results = upcomingDeadlines(new Date("2026-11-30T06:00:00Z"));
    const dates = results.map(({ cycle }) => cycle!.closes!);
    expect(results[0].slug).toBe("eth-zurich-esop");
    expect(dates).toEqual(dates.toSorted());
    expect(upcomingDeadlines(new Date("2100-01-01T00:00:00Z"))).toEqual([]);
  });
});
