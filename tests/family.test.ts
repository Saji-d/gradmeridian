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

test("keeps ordinary-master's exceptions distinct from current eligibility and future law", () => {
  expect(familyFor("IE")?.spouseVisa.status).toBe("exception");
  expect(spouseCanJoin("IE")).toBe(false);
  expect(familyFor("FI")?.spouseVisa.status).toBe("conditional");
  expect(familyFor("FI")?.upcomingRestriction).toMatchObject({
    status: "passed-not-in-force",
    effectiveDate: null,
  });
});
