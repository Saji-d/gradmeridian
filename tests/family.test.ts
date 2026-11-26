import { expect, test } from "vitest";
import { family, familyFor, spouseCanJoin, spouseCanWork } from "../src/lib/family";

test("never treats an unknown or missing answer as permission", () => {
  expect(spouseCanJoin("ZZ")).toBe(false);
  expect(spouseCanWork("ZZ")).toBe(false);
  for (const record of family.items) {
    if (["exception", "no", "unknown"].includes(record.spouseVisa.status)) expect(spouseCanJoin(record.code), record.code).toBe(false);
    if (!["full", "limited"].includes(record.workRights.status)) expect(spouseCanWork(record.code), record.code).toBe(false);
  }
});

test("cites a source for every stated answer and every figure", () => {
  for (const record of family.items) {
    for (const claim of [record.spouseVisa, record.together, record.workRights]) {
      if (claim.status !== "unknown") expect(claim.sourceUrl, record.code).toMatch(/^https?:/);
    }
    for (const item of [...record.funds, ...record.fees, ...record.statistics]) expect(item.sourceUrl, record.code).toMatch(/^https?:/);
    expect(record.statisticsNote.length, record.code).toBeGreaterThan(0);
  }
  expect(familyFor("DE")).toBeDefined();
  // An ordinary master's does not qualify in these two, so the "spouse can come" filter must leave them out.
  expect([spouseCanJoin("AU"), spouseCanJoin("GB")]).toEqual([false, false]);
});

test("keeps decision rates tied to official counts, categories, and periods", () => {
  for (const record of family.items) {
    for (const item of record.statistics) {
      expect(item.accessedOn, `${record.code} ${item.category}`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(item.category, `${record.code} ${item.category}`).not.toMatch(/visitor|tourist/i);
      if (item.rate === null) {
        expect(item.rateBasis, `${record.code} ${item.category}`).toBeNull();
        expect(item.sampleSize).toBeNull();
        continue;
      }
      expect(item.approvedCount, `${record.code} ${item.category}`).not.toBeNull();
      expect(item.refusedCount, `${record.code} ${item.category}`).not.toBeNull();
      expect(item.sampleSize, `${record.code} ${item.category}`).toBe(item.approvedCount! + item.refusedCount!);
      expect(item.rateBasis, `${record.code} ${item.category}`).toBeTruthy();
      expect(item.decidedCount).toBe(item.sampleSize! + (item.withdrawnCount ?? 0));
      expect(item.rate, `${record.code} ${item.category}`).toBeCloseTo(item.approvedCount! / item.sampleSize!, 8);
    }
  }
});

test("includes matched nationality trends and states where decision data is unavailable", () => {
  const germany = familyFor("DE")!;
  expect(germany.statistics.filter((item) => item.nationality === "BD").map((item) => item.period)).toEqual(["2022", "2023", "2024"]);
  expect(germany.statistics.filter((item) => item.nationality === "ALL").map((item) => item.period)).toEqual(["2022", "2023", "2024"]);

  expect(familyFor("AU")?.statistics).toContainEqual(expect.objectContaining({
    nationality: "BD",
    category: expect.stringContaining("secondary"),
    period: "2025-26",
    approvedCount: 3912,
    refusedCount: 1000,
    sampleSize: 4912,
    qualityFlags: ["provisional"],
  }));
  expect(familyFor("GB")?.statistics).toContainEqual(expect.objectContaining({
    nationality: "BD",
    category: expect.stringContaining("dependants"),
    period: "year ending September 2026",
    approvedCount: 735,
    refusedCount: 149,
    withdrawnCount: 74,
    sampleSize: 884,
    qualityFlags: ["provisional"],
  }));
  expect(familyFor("SE")?.statistics).toContainEqual(expect.objectContaining({
    nationality: "BD",
    category: expect.stringContaining("relatives of students"),
    period: "2025",
    approvedCount: 371,
    refusedCount: null,
  }));
  expect(familyFor("CA")?.statistics).toHaveLength(0);
  expect(familyFor("CA")?.statisticsNote).toMatch(/country of residence.*not (?:applicant )?nationality/i);
  expect(familyFor("CH")?.statistics.filter((item) => item.nationality === "BD" && item.qualityFlags.includes("small-count")))
    .toHaveLength(3);
  expect(familyFor("IE")?.statistics.every((item) => item.qualityFlags.includes("low-reliability"))).toBe(true);
});

test("keeps ordinary-master's exceptions distinct from current eligibility and future law", () => {
  expect(familyFor("IE")?.spouseVisa.status).toBe("exception");
  expect(spouseCanJoin("IE")).toBe(false);
  expect(familyFor("FI")?.spouseVisa.status).toBe("conditional");
  expect(familyFor("FI")?.upcomingRestriction).toMatchObject({
    status: "passed-not-in-force",
    effectiveDate: null,
  });
});
