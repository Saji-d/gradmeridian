import type { AcademicCatalog } from "./academic-schema";
import { familyFor } from "./family";

export const canadaWorkPermit = "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/help-your-spouse-common-law-partner-work-canada.html";
export const canadaPermitEvidence = "https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/temporary-residents/foreign-workers/public-policy-competitiveness-economy/c42.html";
export const canadaBudgetSource = "https://www.educanada.ca/live-work-vivre-travailler/prepare-budget-preparer.aspx?lang=eng";

const quebecSource = "https://www.quebec.ca/en/education/study-quebec/required-conditions/costs-studies";
const quebecAmounts = [
  { applies: "student" as const, amount: 24617 },
  { applies: "both" as const, amount: 34814 },
].map((item) => ({
  ...item, currency: "CAD", period: "year" as const, sourceUrl: quebecSource, reviewedOn: "2026-11-28",
  note: "Québec basic needs for applications from 1 January 2026. Budget tuition and round-trip transportation separately.",
}));

export function studyFunds(country: string, universitySlug?: string) {
  const family = familyFor(country);
  const nationalAmounts = family?.funds.map((item) => ({ ...item, reviewedOn: family.reviewedOn })) ?? [];
  if (country !== "CA") return nationalAmounts;
  // McGill is the sole Québec institution in the current Canadian catalogue.
  if (universitySlug === "mcgill-university") return quebecAmounts;
  if (universitySlug) return nationalAmounts;
  return [...nationalAmounts, ...quebecAmounts];
}

type CanadianProgramme = Pick<AcademicCatalog["programs"][number], "slug" | "degree" | "durationMonths">;

export function canadianMasterDuration(programme: CanadianProgramme) {
  const master = programme.degree && /^(?:MSc(?:AC)?|MMath|MDSAI|MISt|Master)\b/i.test(programme.degree);
  if (!master || programme.durationMonths == null) {
    return { state: "unknown", detail: "Confirm the degree type and documented duration with the university." };
  }
  return programme.durationMonths >= 16
    ? { state: "satisfied for reference", detail: `The listed ${programme.durationMonths}-month master’s duration reaches the current threshold. Confirm the minimum duration on the letter of acceptance or enrolment proof.` }
    : { state: "missing for this route", detail: `The listed ${programme.durationMonths}-month master’s is below the current threshold. Check the separately listed IRCC routes if applicable.` };
}

const vectorRecognition = "https://vectorinstitute.ai/research-talent/students/ai-masters-programs/";
const vectorAward = "vector-ontario-artificial-intelligence-scholarship";

export const canadianFundingReferences: Record<string, { detail: string; source: string; award?: string }> = {
  "university-of-british-columbia-computer-science-msc": {
    detail: "UBC describes a typical two-year research MSc and different student funding packages for the thesis and essay options. Ask for the package and duration in writing for your intake.",
    source: "https://www.grad.ubc.ca/prospective-students/graduate-degree-programs/master-of-science-computer-science",
  },
  "university-of-waterloo-data-science-and-artificial-intelligence-co-op": {
    detail: "Vector lists this programme in its recognised Ontario routes. Ask the programme about nomination and the 2028 competition.",
    source: vectorRecognition, award: vectorAward,
  },
  "university-of-waterloo-data-science": {
    detail: "Vector lists this research MMath in its recognised Ontario routes. Ask the programme about nomination and the 2028 competition.",
    source: vectorRecognition, award: vectorAward,
  },
  "university-of-toronto-applied-computing": {
    detail: "Past Vector recipients include Toronto MScAC students. Ask whether your AI study plan can be nominated for the 2028 competition.",
    source: "https://vectorinstitute.ai/research-talent/students/scholarships/", award: vectorAward,
  },
};
