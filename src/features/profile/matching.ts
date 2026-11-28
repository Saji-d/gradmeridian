import { deadlineOrder, deadlinePassed } from "../../lib/deadline";
import { dhakaDate } from "../../lib/format-date";
import type { Scholarship } from "@/lib/scholarship-schema";
import { interleavePriorityDestinations } from "./destination-priority";
import type { Preferences, Profile } from "./profile";

import { expandedRules, type Result, type Evidence, type Factor, type ReviewedRules } from "./eligibility-rules";
export type { State } from "./eligibility-rules";

type Requirement = Result & { label: string; evidence?: Evidence };

const australia: Evidence = {
  url: "https://www.dfat.gov.au/sites/default/files/australia-awards-bangladesh-information-for-intake.pdf",
  reviewedOn: "2026-11-27",
  catalogueReviewedOn: "2026-11-25",
  cycle: "2027 entry",
};

const mext: Evidence = {
  url: "https://www.bd.emb-japan.go.jp/itpr_ja/00_000706.html",
  reviewedOn: "2026-11-27",
  catalogueReviewedOn: "2026-11-25",
  cycle: "2027 Embassy recommendation",
};

// These catalogue snapshots include a Bangladesh-specific route or intake.
const bangladeshRoutes = new Set([
  "australia-awards-bangladesh", "chevening-bangladesh", "global-korea-scholarship-graduate",
  "mext-research-bangladesh", "stipendium-hungaricum",
]);

const rulebook: Record<string, ReviewedRules> = {
  ...expandedRules,
  "mext-research-bangladesh": {
    mandatory: [
      {
        label: "Citizenship",
        evidence: mext,
        evaluate: ({ nationality }) => !nationality
          ? { state: "unknown", reason: "Add your citizenship to check the Bangladesh embassy route condition." }
          : nationality === "BD"
            ? { state: "satisfied", reason: "The Bangladesh embassy route is open to Bangladeshi citizens." }
            : { state: "not satisfied", reason: "The Bangladesh embassy route requires Bangladeshi citizenship." },
      },
      {
        label: "Age",
        evidence: mext,
        evaluate: ({ birthDate }) => !birthDate
          ? { state: "unknown", reason: "Add your date of birth to check the age criterion." }
          : birthDate >= "1992-04-02"
            ? { state: "satisfied", reason: "The 2027 research-student call sets a standard cutoff of 2 April 1992." }
            : { state: "unknown", reason: "The standard 2027 cutoff is 2 April 1992; the linked guidelines allow only limited country-situation exceptions. Confirm with the embassy." },
      },
      {
        label: "Field of study",
        evidence: mext,
        evaluate: () => ({
          state: "unknown",
          reason: "The proposed field must match or be related to prior university study. Confirm the field with the embassy.",
        }),
      },
    ],
  },
  "australia-awards-bangladesh": {
    mandatory: [
      {
        label: "Citizenship and residency",
        evidence: australia,
        evaluate: ({ nationality, residenceCountry, plannedApplicationCountry }) => {
          const countries = [nationality, residenceCountry, plannedApplicationCountry];
          if (countries.some((code) => code && code !== "BD")) {
            return { state: "not satisfied", reason: "The Bangladesh intake requires Bangladeshi citizenship, residence and application from Bangladesh." };
          }
          return countries.every((code) => code === "BD")
            ? { state: "satisfied", reason: "All three country details match the Bangladesh intake condition." }
            : { state: "unknown", reason: "Add your citizenship, residence and planned application country." };
        },
      },
      {
        label: "Bangladesh University Grants Commission recognition",
        evidence: australia,
        evaluate: ({ allDegreesCompletedInBangladesh, ugcRecognizedDegree }) => {
          if (allDegreesCompletedInBangladesh === "no") {
            return { state: "not applicable", reason: "This condition applies when all your degrees were completed in Bangladesh." };
          }
          if (allDegreesCompletedInBangladesh === "pending" || ugcRecognizedDegree === "pending") {
            return { state: "pending", reason: "Degree completion or recognition is pending." };
          }
          if (!allDegreesCompletedInBangladesh || !ugcRecognizedDegree) {
            return { state: "unknown", reason: "Record where you completed your degrees and check Bangladesh University Grants Commission recognition." };
          }
          return ugcRecognizedDegree === "yes"
            ? { state: "satisfied", reason: "You reported a degree from a recognized university." }
            : { state: "not satisfied", reason: "At least one degree must come from a recognized university when all were completed in Bangladesh." };
        },
      },
      {
        label: "English proficiency",
        evidence: australia,
        evaluate: ({ englishProficiency }) =>
          englishProficiency === "pending"
            ? { state: "pending", reason: "English proficiency is in progress. Check the official pathways and score validity date." }
            : { state: "unknown", reason: "Verify the test, validity date, score thresholds and any alternate pathway using the official call." },
      },
    ],
    alignment: [{
      label: "Experience preference",
      evidence: australia,
      weight: 1,
      evaluate: ({ relevantFullTimeExperienceMonths: months, courseBuildsOnPriorStudy }) => {
        if (months == null || !courseBuildsOnPriorStudy) {
          return { state: "unknown", reason: "Record relevant full-time work and whether the course builds on your prior study." };
        }
        if (courseBuildsOnPriorStudy === "pending") return { state: "pending", reason: "The proposed course is pending." };
        return months >= 60 && courseBuildsOnPriorStudy === "yes"
          ? { state: "satisfied", reason: "The proposed course builds on prior study and you reported at least five years of relevant, consistent full-time work." }
          : { state: "not satisfied", reason: "The combined prior study and five-year experience preference is unmet." };
      },
    }],
  },
};

export function mandatoryStatus(requirements: Result[]) {
  if (!requirements.length) return "Needs verification";
  if (requirements.some(({ state }) => state === "not satisfied")) return "Mandatory requirement unmet";
  if (requirements.every(({ state }) => state === "not applicable")) return "Needs verification";
  if (requirements.some(({ state }) => state === "unknown" || state === "pending")) return "Needs verification";
  return "Evaluated requirements satisfied";
}

export function evaluateAlignment(factors: Factor[], profile: Profile, today = dhakaDate(new Date())) {
  const results = factors.map(({ label, evidence, weight, evaluate }) => ({ label, evidence, weight, ...evaluate(profile, today) }));
  const applicable = results.filter(({ state }) => state !== "not applicable");
  const total = applicable.reduce((sum, { weight }) => sum + weight, 0);
  const score = total > 0 && applicable.every(({ state }) => state === "satisfied" || state === "not satisfied")
    ? Math.round(100 * applicable.reduce((sum, { weight, state }) => sum + (state === "satisfied" ? weight : 0), 0) / total)
    : null;
  return { score, results };
}

function matchesEvidence(award: Scholarship, evidence: Evidence, today: string) {
  const age = Date.parse(today) - Date.parse(evidence.reviewedOn);
  return award.cycle?.label === evidence.cycle && award.verifiedOn === (evidence.catalogueReviewedOn ?? evidence.reviewedOn) &&
    age >= 0 && age <= 366 * 86400000;
}

export function eligibilityCoverage(awards: Scholarship[], today: string) {
  return awards.filter((award) => Object.hasOwn(rulebook, award.slug) &&
    rulebook[award.slug].mandatory.some(({ evidence, unverifiable }) => !unverifiable && matchesEvidence(award, evidence, today)));
}

export function evaluate(award: Scholarship, profile: Profile, today: string) {
  const reviewed = Object.hasOwn(rulebook, award.slug) ? rulebook[award.slug] : undefined;
  const rules = (reviewed?.mandatory ?? []).filter(({ evidence }) => matchesEvidence(award, evidence, today));
  if (rules.length && bangladeshRoutes.has(award.slug) && profile.nationality !== "BD") {
    const requirement: Requirement = {
      label: "Route citizenship",
      state: profile.nationality ? "not applicable" : "unknown",
      reason: profile.nationality
        ? "This catalogue snapshot covers the Bangladesh route."
        : "Add your citizenship to check whether this route applies.",
    };
    return {
      routeAvailable: false, requirements: [requirement], gaps: profile.nationality ? [] : [requirement],
      completeness: 0, applicable: profile.nationality ? 0 : 1, alignment: evaluateAlignment([], profile),
    };
  }
  const requirements: Requirement[] = rules.map(({ label, evidence, evaluate, unverifiable }) => {
    const result = evaluate(profile, today);
    return { label, evidence, ...result, state: unverifiable ? "unknown" : result.state };
  });
  for (const { label, detail, mandatory } of award.eligibility) {
    if (mandatory === false || requirements.some((entry) => entry.label === label)) continue;
    requirements.push({ label, state: "unknown", reason: detail });
  }
  if (award.english && !requirements.some(({ label }) => label === "English proficiency")) {
    requirements.push({ label: "English proficiency", state: "unknown", reason: award.english });
  }
  requirements.push({ label: "Full call", state: "unknown", reason: "Confirm the remaining award and programme requirements with the provider." });

  const gaps = requirements.filter(({ state }) => state !== "satisfied" && state !== "not applicable");
  const applicable = requirements.filter(({ state }) => state !== "not applicable");
  const completeness = applicable.filter(({ state }) => state === "satisfied" || state === "not satisfied").length;
  const alignment = evaluateAlignment((reviewed?.alignment ?? [])
    .filter(({ evidence }) => matchesEvidence(award, evidence, today)), profile, today);
  return { routeAvailable: true, requirements, gaps, completeness, applicable: applicable.length, alignment };
}

export function personalStatus({ routeAvailable, requirements }: ReturnType<typeof evaluate>) {
  if (routeAvailable) return mandatoryStatus(requirements);
  return requirements[0].state === "unknown" ? "Citizenship needed" : "Route does not apply";
}

function disciplineKey(field: string) {
  const normalized = field.trim().toLowerCase();
  if (["cse", "computer science and engineering", "computer science & engineering", "computer science"].includes(normalized)) {
    return "computer science";
  }
  if (normalized === "information system") return "information systems";
  return normalized;
}

export const matchSorts = {
  alignment: "Highest profile alignment",
  funding: "Fully funded first",
  deadline: "Upcoming deadlines",
  country: "Preferred countries",
  fields: "Relevant academic fields",
  gaps: "Fewest unresolved requirements",
  recent: "Recently reviewed",
};

export function sortMatches(awards: Scholarship[], profile: Profile, preferences: Preferences, sort: string, now: Date, ownerDestinations = false) {
  const today = dhakaDate(now);
  const disciplines = new Set((profile.preferredDisciplines ?? []).map(disciplineKey));
  const items = awards.filter(({ countryCode }) =>
    !preferences.excludedCountries.includes(countryCode) &&
    (!preferences.includedCountries.length || preferences.includedCountries.includes(countryCode)),
  ).map((award) => {
    const rank = preferences.prioritizedCountries.indexOf(award.countryCode);
    const evaluation = evaluate(award, profile, today);
    const fields = evaluation.routeAvailable ? award.fields.filter((field) => disciplines.has(disciplineKey(field))) : [];
    const closed = deadlinePassed(award.cycle, now);
    const unmet = evaluation.routeAvailable && mandatoryStatus(evaluation.requirements) === "Mandatory requirement unmet";
    // Open possibilities come first, then awards that do not fit, then closed cycles, whatever the chosen sort.
    const tier = closed ? 2 : !evaluation.routeAvailable || unmet ? 1 : 0;
    // A score beside a failed requirement or a closed cycle would mislead.
    const score = tier === 0 ? evaluation.alignment.score : null;
    const deadline = evaluation.routeAvailable && !closed ? award.cycle?.closes ?? null : null;
    const order = deadline ? deadlineOrder(award.cycle, now) : Number.MAX_SAFE_INTEGER;
    return { award, fields, closed, unmet, tier, score, priority: rank < 0 ? Infinity : rank, deadline, order, ...evaluation };
  });
  type Compare = (a: (typeof items)[number], b: (typeof items)[number]) => number;
  const compare: Record<keyof typeof matchSorts, Compare> = {
    alignment: (a, b) => (b.score ?? -1) - (a.score ?? -1),
    funding: (a, b) => Number(b.award.fundingType === "full") - Number(a.award.fundingType === "full"),
    deadline: (a, b) => a.order - b.order,
    country: (a, b) => a.priority - b.priority,
    fields: (a, b) => b.fields.length - a.fields.length,
    gaps: (a, b) => a.gaps.length - b.gaps.length,
    recent: (a, b) => b.award.verifiedOn.localeCompare(a.award.verifiedOn),
  };
  const chosen = Object.hasOwn(compare, sort) ? compare[sort as keyof typeof compare] : compare.alignment;
  const compareName: Compare = (a, b) =>
    a.award.name.localeCompare(b.award.name) || a.award.slug.localeCompare(b.award.slug);
  const ownerOrder = ownerDestinations && ["alignment", "country"].includes(sort);
  const compareRank: Compare = (a, b) => a.tier - b.tier || chosen(a, b) || (ownerOrder ? a.priority - b.priority : 0);
  items.sort((a, b) => compareRank(a, b) || compareName(a, b));
  if (!ownerOrder) return items;
  return interleavePriorityDestinations(items, ({ award }) => award.countryCode,
    ({ tier, score, priority }) => `${tier}:${sort === "alignment" ? score : "country"}:${priority}`, compareRank);
}
