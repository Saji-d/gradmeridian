import { describe, expect, test } from "vitest";
import { scholarships } from "../src/lib/catalog";
import { uniqueWorkMonths } from "../src/features/profile/eligibility-rules";
import { eligibilityCoverage, evaluate, mandatoryStatus, matchSorts, sortMatches, type State } from "../src/features/profile/matching";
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
    expect(evaluate(changed, { nationality: "NZ" }, "2026-11-27").routeAvailable).toBe(true);
    expect(mandatoryStatus(evaluate(australia, { nationality: "NZ" }, "2027-11-29").requirements)).toBe("Needs verification");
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
  expect(ubc.tier).toBe(2);
  expect(ubc.closed).toBe(true);
  expect(mandatoryStatus(ubc.requirements)).toBe("Needs verification");
});

test("default exclusions are editable preferences and country codes are checked", () => {
  expect(defaultExcludedCountries).toEqual(["IN", "PK", "LK", "BT", "NP", "AF"]);
  expect(["BD", "SE", "FI", "EU"].every(isCountryCode)).toBe(true);
  expect(["ZZ", "QQ", "Germany"].some(isCountryCode)).toBe(false);
});

test("counts distinct full DAAD work months and excludes work after application", () => {
  const award = scholarships.items.find(({ slug }) => slug === "daad-epos")!;
  const periods = [{ start: "2023-01", end: "2024-01" }, { start: "2023-06", end: "2024-06" }];
  const check = (relevantWorkPeriods: Profile["relevantWorkPeriods"], daadApplicationDate = "2026-11-27") =>
    evaluate(award, { relevantWorkPeriods, daadApplicationDate }, "2026-11-27").requirements.find(({ label }) => label === "Work experience");
  expect(uniqueWorkMonths(periods, "2024-04")).toBe(15);
  expect(check(periods)?.state).toBe("unknown");
  const completed = [...periods, { start: "2024-06", end: "2025-01" }];
  expect(check(completed)?.state).toBe("satisfied");
  expect(check(completed, "2024-12-31")?.state).toBe("unknown");
  expect(profileImportSchema.safeParse({ version: 2, profile: { relevantWorkPeriods: [{ start: "2024-09", end: "2024-03" }] } }).success).toBe(false);
});

test("uses scoped, cycle-bound fee status and withholds conflicting evidence", () => {
  const award = scholarships.items.find(({ slug }) => slug === "kth-scholarship-2027")!;
  const profile = { feeExemptAwards: [award.slug] };
  const check = (item: typeof award, record: Profile) => evaluate(item, record, "2026-11-27");
  expect(mandatoryStatus(check(award, profile).requirements)).toBe("Mandatory requirement unmet");
  expect(check(award, profile).requirements[0].evidence).toMatchObject({
    cycle: "Autumn 2027 admission", reviewedOn: "2026-11-27",
  });
  expect(mandatoryStatus(check(award, { ...profile, feePayingAwards: [award.slug] }).requirements)).toBe("Needs verification");
  expect(mandatoryStatus(check({ ...award, verifiedOn: "2026-11-27" }, profile).requirements)).toBe("Needs verification");
});

test("checks the Maastricht age boundary and leaves other conditions unresolved", () => {
  const award = scholarships.items.find(({ slug }) => slug === "maastricht-nl-high-potential")!;
  const age = (birthDate: string) => evaluate(award, { birthDate }, "2026-11-27").requirements.find(({ label }) => label === "Age");
  expect(age("1991-09-01")?.state).toBe("not satisfied");
  expect(age("1991-09-02")?.state).toBe("satisfied");
});

test("recognizes CSE as a computer science field preference without changing mandatory checks", () => {
  const item = sortMatches(scholarships.items, { preferredDisciplines: ["CSE"] }, preferences, "fields", today)
    .find(({ award }) => award.slug === "kaust-fellowship")!;
  expect(item.fields).toEqual(["Computer science"]);
  expect(mandatoryStatus(item.requirements)).toBe("Needs verification");
});

test("keeps the Türkiye general threshold separate from the health-sciences threshold", () => {
  const award = scholarships.items.find(({ slug }) => slug === "turkiye-scholarships-graduate")!;
  const check = (cgpa: number) => evaluate(award, { cgpa, gradingScale: 100 }, "2026-11-27")
    .requirements.find(({ label }) => label === "Master’s academic threshold");
  expect(check(74)?.state).toBe("not satisfied");
  expect(check(75)?.state).toBe("unknown");
  expect(check(89)?.state).toBe("unknown");
  expect(check(90)?.state).toBe("satisfied");
});

test("keeps a below-minimum LiU GPA unresolved instead of failing the alternative route", () => {
  const award = scholarships.items.find(({ slug }) => slug === "liu-international-scholarship-2027")!;
  const check = (cgpa: number, gradingScale = 4) => evaluate(award, { cgpa, gradingScale }, "2026-11-27")
    .requirements.find(({ label }) => label === "Academic minimum");
  expect(check(3.5)?.state).toBe("satisfied");
  expect(check(3.4)?.state).toBe("unknown");
  expect(check(90, 100)?.state).toBe("unknown");
});

test("checks the newly readable award conditions conservatively", () => {
  const award = (slug: string) => scholarships.items.find((item) => item.slug === slug)!;
  const requirement = (slug: string, profile: Profile, label: string) =>
    evaluate(award(slug), profile, "2026-11-27").requirements.find((item) => item.label === label);

  expect(requirement("france-excellence-eiffel", { nationality: "FR" }, "Nationality")?.state).toBe("not satisfied");
  expect(requirement("france-excellence-eiffel", { nationality: "BD" }, "Nationality")?.state).toBe("unknown");
  expect(requirement("france-excellence-eiffel", { birthDate: "1997-03-31" }, "Master’s age limit")?.state).toBe("not satisfied");
  expect(requirement("france-excellence-eiffel", { birthDate: "1997-04-01" }, "Master’s age limit")?.state).toBe("satisfied");
  expect(requirement("france-excellence-eiffel", {}, "Master’s age limit")?.state).toBe("unknown");

  expect(requirement("gates-cambridge-international", { nationality: "GB" }, "Nationality")?.state).toBe("not satisfied");
  expect(requirement("gates-cambridge-international", { nationality: "US", residenceCountry: "US" }, "Nationality")?.state).toBe("not applicable");
  expect(requirement("gates-cambridge-international", { nationality: "US", residenceCountry: "BD" }, "Nationality")?.state).toBe("satisfied");
  expect(requirement("gates-cambridge-international", { nationality: "US" }, "Nationality")?.state).toBe("unknown");
  expect(requirement("gates-cambridge-international", { nationality: "BD" }, "Nationality")?.state).toBe("satisfied");

  expect(requirement("maeci-italian-government-grants", { birthDate: "1995-03-26" }, "Age")?.state).toBe("unknown");
  expect(requirement("maeci-italian-government-grants", { birthDate: "1996-01-01" }, "Age")?.state).toBe("unknown");
  expect(requirement("maeci-italian-government-grants", { birthDate: "1997-03-27" }, "Age")?.state).toBe("satisfied");

  expect(requirement("global-korea-scholarship-graduate", { nationality: "BD", birthDate: "1986-09-01" }, "Age")?.state).toBe("unknown");
  expect(requirement("global-korea-scholarship-graduate", { nationality: "BD", birthDate: "1981-09-02" }, "Age")?.state).toBe("unknown");
  expect(requirement("global-korea-scholarship-graduate", { nationality: "BD", birthDate: "1981-09-01" }, "Age")?.state).toBe("not satisfied");
  expect(requirement("global-korea-scholarship-graduate", { nationality: "BD", birthDate: "1986-09-02" }, "Age")?.state).toBe("satisfied");
});

test("checks the recovered official sources conservatively", () => {
  const award = (slug: string) => scholarships.items.find((item) => item.slug === slug)!;
  const requirement = (slug: string, profile: Profile, label: string) =>
    evaluate(award(slug), profile, "2026-11-27").requirements.find((item) => item.label === label);

  expect(requirement("ubc-mastercard-foundation-scholars", { nationality: "KE" }, "Citizenship or refugee status")?.state).toBe("satisfied");
  expect(requirement("ubc-mastercard-foundation-scholars", { nationality: "BD" }, "Citizenship or refugee status")?.state).toBe("unknown");
  expect(requirement("ubc-mastercard-foundation-scholars", { birthDate: "1989-12-31" }, "Age")?.state).toBe("unknown");
  expect(requirement("ubc-mastercard-foundation-scholars", { birthDate: "1990-01-01" }, "Age")?.state).toBe("unknown");

  expect(requirement("mbzuai-msc-funding", { cgpa: 2.9, gradingScale: 4 }, "Minimum CGPA floor")?.state).toBe("not satisfied");
  expect(requirement("mbzuai-msc-funding", { cgpa: 3, gradingScale: 4 }, "Minimum CGPA floor")?.state).toBe("satisfied");
  expect(requirement("mbzuai-msc-funding", { cgpa: 90, gradingScale: 100 }, "Minimum CGPA floor")?.state).toBe("unknown");

  const mext = { nationality: "BD", birthDate: "1992-04-02" };
  expect(requirement("mext-research-bangladesh", mext, "Citizenship")?.state).toBe("satisfied");
  expect(requirement("mext-research-bangladesh", mext, "Age")?.state).toBe("satisfied");
  expect(requirement("mext-research-bangladesh", { ...mext, birthDate: "1992-04-01" }, "Age")?.state).toBe("unknown");
  expect(requirement("mext-research-bangladesh", mext, "Field of study")?.state).toBe("unknown");
});

test("counts only cycle-bound verified rules against the bundled catalogue", () => {
  const covered = eligibilityCoverage(scholarships.items, "2026-11-27");
  expect(scholarships.items).toHaveLength(94);
  expect(covered).toHaveLength(25);
  expect(scholarships.items.filter((award) => !covered.includes(award)).map(({ slug }) => slug).sort()).toEqual([
    "abo-akademi-early-commitment",
    "abo-akademi-second-year-waiver",
    "adb-japan-scholarship-program",
    "axel-adler-scholarship-2027",
    "bologna-international-talents",
    "bonn-deutschlandstipendium-2026",
    "chalmers-avancez-scholarship-2027",
    "chalmers-ipoet-scholarship-2027",
    "codas-scholarships-2027",
    "cybermacs-erasmus-mundus",
    "cybersure-emjm-scholarship-2027",
    "cyberus-consortium-scholarship-2027",
    "daad-study-scholarships-stem-2027",
    "dalarna-first-scholarship",
    "deai-erasmus-mundus-scholarship-2027",
    "dsu-toscana-university-of-pisa-2026",
    "ediss-consortium-scholarship-2027",
    "ediss-erasmus-mundus-scholarship-2027",
    "ediss-tuition-waiver-2027",
    "edisu-pavia-ordinary-scholarship-2026",
    "edisu-piemonte-scholarship-2026",
    "emai-tuition-fee-waiver-2027",
    "emildai-scholarships-and-waivers-2027",
    "emlds-erasmus-mundus",
    "erasmus-mundus-joint-masters",
    "friedrich-ebert-international-students-masters",
    "geotech-erasmus-mundus",
    "gist-international-graduate-scholarship",
    "grenfin-erasmus-mundus",
    "halmstad-university-scholarship",
    "imaging-erasmus-mundus",
    "intermaths-erasmus-mundus",
    "ipcvai-erasmus-mundus-scholarship-2027",
    "ireland-international-education-scholarship",
    "jonkoping-university-scholarship",
    "jyu-continuing-student-scholarship-2027",
    "kaist-global-presidential-scholarship-masters",
    "kaist-international-graduate-scholarship",
    "karlstad-eh-international-scholarship-2027",
    "karlstad-erna-gruppen-scholarship-2027",
    "karlstad-global-scholarship-2027",
    "karlstad-infrakraft-scholarship-2027",
    "karlstad-lofbergs-scholarship-2027",
    "karlstad-uddeholms-scholarship-2027",
    "lund-global-scholarship-2027",
    "lut-masters-second-year-scholarship-2027",
    "maths-disc-erasmus-mundus",
    "orebro-university-scholarship",
    "oulu-masters-continuing-tuition-waiver-2027",
    "oxford-clarendon",
    "padua-international-excellence-2026",
    "padua-regional-scholarship-2026",
    "polimi-gold-scholarship-2027",
    "polimi-platinum-scholarship-2027",
    "postech-ruth-satter-international-graduate-scholarship",
    "skovde-masters-scholarship",
    "stockholm-university-scholarship-scheme-2027",
    "sydney-rtp-international-research-masters-2028",
    "tampere-early-bird-discount-2027",
    "tudelft-microelectronics-scholarship-2027",
    "tudelft-van-effen-excellence-2027",
    "turku-masters-continuing-student-scholarship-2027",
    "uef-first-year-early-bird",
    "uef-second-year-progress-waiver",
    "umea-international-scholarship-2027",
    "unitrento-disi-international-scholarship",
    "vaasa-academic-achievement",
    "vaasa-international-excellence",
    "waterloo-international-masters-award-excellence",
  ]);
  expect(eligibilityCoverage(scholarships.items, "2027-11-28")).toHaveLength(25);
  expect(eligibilityCoverage(scholarships.items, "2027-11-29")).toHaveLength(0);
});

test.each<[string, Profile, string, State]>([
  ["lund-global-scholarship-2027", { nationality: "BD" }, "Nationality", "unknown"],
  ["lund-global-scholarship-2027", { feeExemptAwards: ["lund-global-scholarship-2027"] }, "Tuition status", "unknown"],
  ["swedish-institute-global-professionals-2027", { nationality: "BY" }, "Citizenship and public-sector exclusion", "unknown"],
  ["swedish-institute-global-professionals-2027", { nationality: "GE" }, "Citizenship and public-sector exclusion", "unknown"],
  ["swedish-institute-global-professionals-2027", { nationality: "KE" }, "Citizenship and public-sector exclusion", "satisfied"],
  ["cambridge-trust-international-masters", { feePayingAwards: ["cambridge-trust-international-masters"] }, "Fee status", "unknown"],
  ["cambridge-trust-international-masters", { cambridgeInternationalFeeStatus: "no" }, "Fee status", "not satisfied"],
  ["cambridge-trust-international-masters", { cambridgeInternationalFeeStatus: "yes" }, "Fee status", "satisfied"],
  ["eth-zurich-esop", { ethMastersEnrolledOrCompleted: "yes" }, "Prior master’s", "unknown"],
  ["eth-zurich-esop", { ethMastersEnrolledOrCompleted: "no" }, "Prior master’s", "satisfied"],
  ["stipendium-hungaricum", { nationality: "BD" }, "Sending partner citizenship", "satisfied"],
])("evaluates source-specific inputs for %s", (slug, profile, label, state) => {
  const award = scholarships.items.find((item) => item.slug === slug)!;
  expect(evaluate(award, profile, "2026-11-27").requirements).toContainEqual(expect.objectContaining({ label, state }));
});
