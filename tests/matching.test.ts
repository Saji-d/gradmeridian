import { describe, expect, test } from "vitest";
import { scholarships } from "../src/lib/catalog";
import { mandatoryStatus, matchSorts, sortMatches, type State } from "../src/features/profile/matching";
import { defaultExcludedCountries, isCountryCode, preferencesSchema, profileImportSchema, type Profile } from "../src/features/profile/profile";

const today = new Date("2026-11-27T06:00:00Z");
const preferences = preferencesSchema.parse({});
const australia = scholarships.items.find(({ slug }) => slug === "australia-awards-bangladesh")!;
const qualified: Profile = {
  nationality: "BD", residenceCountry: "BD", plannedApplicationCountry: "BD",
  relevantFullTimeExperienceMonths: 60, courseBuildsOnPriorStudy: "yes",
};

function match(profile: Profile, day = today) {
  return sortMatches([australia], profile, preferences, "alignment", day)[0];
}

describe("mandatory eligibility", () => {
  test.each<[State, Profile, string]>([
    ["satisfied", qualified, "Citizenship and residency"],
    ["not applicable", { nationality: "NZ" }, "Route citizenship"],
    ["unknown", { nationality: "BD" }, "Citizenship and residency"],
    ["pending", { nationality: "BD", englishProficiency: "pending" }, "English proficiency"],
    ["not applicable", { nationality: "BD", allDegreesCompletedInBangladesh: "no" }, "Bangladesh University Grants Commission recognition"],
  ])("returns %s if the supplied evidence supports it", (state, profile, label) => {
    expect(match(profile).requirements).toContainEqual(expect.objectContaining({ label, state }));
  });

  test("preserves a mandatory failure even with full optional alignment", () => {
    const result = match({ ...qualified, residenceCountry: "NZ" });
    expect(mandatoryStatus(result.requirements)).toBe("Mandatory requirement unmet");
    expect(result.alignment.score).toBe(100);
    expect(result.gaps.some(({ state }) => state === "not satisfied")).toBe(true);
  });

  test.each([undefined, "NZ"])("withholds Bangladesh criteria and alignment for citizenship %s", (nationality) => {
    const matches = sortMatches(scholarships.items, { ...qualified, nationality }, preferences, "deadline", today);
    const scoped = matches.filter(({ routeAvailable }) => !routeAvailable);
    expect(scoped).toHaveLength(5);
    expect(matches.find(({ award }) => award.slug === "commonwealth-masters")?.routeAvailable).toBe(true);
    for (const item of scoped) {
      expect(item.requirements.map(({ label }) => label)).toEqual(["Route citizenship"]);
      expect(item.alignment.score).toBeNull();
      expect(item.deadline).toBeNull();
      expect(item.fields).toEqual([]);
    }
  });

  test("requires verification when a source is stale or a cycle changes", () => {
    expect(match(qualified, new Date("2028-01-01T06:00:00Z")).alignment.score).toBeNull();
    expect(mandatoryStatus(match(qualified, new Date("2028-01-01T06:00:00Z")).requirements)).toBe("Needs verification");
    const changed = { ...australia, cycle: { ...australia.cycle!, label: "2028 entry" } };
    expect(sortMatches([changed], qualified, preferences, "alignment", today)[0].completeness).toBe(0);
  });

  test("reports only evaluated requirements as satisfied and does not treat empty rules as eligible", () => {
    expect(mandatoryStatus([{ state: "satisfied", reason: "fixture" }])).toBe("Evaluated requirements satisfied");
    expect(mandatoryStatus([])).toBe("Needs verification");
    expect(mandatoryStatus([{ state: "not applicable", reason: "fixture" }])).toBe("Needs verification");
  });

  test("withholds alignment until the documented factor is resolved and respects its boundary", () => {
    expect(match({ ...qualified, courseBuildsOnPriorStudy: null }).alignment.score).toBeNull();
    expect(match({ ...qualified, relevantFullTimeExperienceMonths: 59 }).alignment.score).toBe(0);
    expect(match(qualified).alignment.score).toBe(100);
    expect(mandatoryStatus(match(qualified).requirements)).toBe("Needs verification");
  });

  test("applies each user's exclusions and exact preferred fields independently", () => {
    const custom = preferencesSchema.parse({ excludedCountries: ["AU"] });
    expect(sortMatches([australia], qualified, custom, "country", today)).toEqual([]);
    expect(sortMatches([australia], qualified, preferences, "country", today)).toHaveLength(1);
    const profile = { ...qualified, preferredDisciplines: [australia.fields[0]] };
    expect(sortMatches([australia], profile, preferences, "fields", today)[0].fields).toEqual(profile.preferredDisciplines);
  });
});

test("profile import is strict and preserves unknown values and publication status", () => {
  const payload = { version: 1, profile: {
    cgpa: null, publications: [{ title: "Fictional work", status: "under-review" }],
  } };
  expect(profileImportSchema.parse(payload)).toEqual(payload);
  expect(profileImportSchema.safeParse({ ...payload, owner_id: "fictional" }).success).toBe(false);
  const version2 = { version: 2, profile: { timeZone: "Asia/Dhaka", comparisonCurrency: "BDT", preferredSpecialisation: "Fictional topic" } };
  expect(profileImportSchema.parse(version2)).toEqual(version2);
  expect(profileImportSchema.safeParse({ version: 2, profile: { timeZone: "Nowhere/Fictional" } }).success).toBe(false);
  expect(profileImportSchema.safeParse({ version: 3, profile: {} }).success).toBe(false);
  expect(profileImportSchema.safeParse({ version: 1, profile: { cgpa: 4, gradingScale: 3 } }).success).toBe(false);
  expect(preferences.excludedCountries).toEqual([]);
  expect(preferencesSchema.parse({ excludedCountries: [] }).excludedCountries).toEqual([]);
});

test("never ranks closed or ineligible awards above open ones, or scores them", () => {
  const profile = { ...qualified, residenceCountry: "NZ" };
  for (const sort of Object.keys(matchSorts)) {
    const items = sortMatches(scholarships.items, profile, preferences, sort, today);
    const tiers = items.map(({ tier }) => tier);
    expect(tiers, sort).toEqual([...tiers].sort((a, b) => a - b));
    expect(items.filter(({ tier }) => tier > 0).every(({ score }) => score === null), sort).toBe(true);
  }
});

test("lists dated open deadlines first, before undated and closed awards", () => {
  const items = sortMatches(scholarships.items, { nationality: "BD" }, preferences, "deadline", today);
  expect(items[0].award.slug).toBe("eth-zurich-esop");
  const orders = items.filter(({ tier }) => tier === 0).map(({ order }) => order);
  expect(orders).toEqual([...orders].sort((a, b) => a - b));
  const ubc = items.find(({ award }) => award.slug === "ubc-mastercard-foundation-scholars")!;
  expect(ubc.tier).toBe(1);
});

test("default exclusions are editable preferences and country codes are checked", () => {
  expect(defaultExcludedCountries).toEqual(["IN", "PK", "LK", "BT", "NP", "AF"]);
  expect(["BD", "SE", "FI", "EU"].every(isCountryCode)).toBe(true);
  expect(["ZZ", "QQ", "Germany"].some(isCountryCode)).toBe(false);
});
