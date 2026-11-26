import type { Profile } from "./profile";

export type State = "satisfied" | "not satisfied" | "unknown" | "pending" | "not applicable";
export type Result = { state: State; reason: string };
export type Evidence = { url: string; reviewedOn: string; cycle: string; catalogueReviewedOn?: string };
export type Rule = { label: string; evidence: Evidence; evaluate: (profile: Profile, today: string) => Result };
export type Factor = Rule & { weight: number };
export type ReviewedRules = { mandatory: Rule[]; alignment?: Factor[] };

const commonwealth = new Set("BD BZ BW DM SZ FJ GA GM GH GD GY IN JM KE KI LS MW MY MV MU MS MZ NA NR NG PK PG RW SH LC VC WS SL SB ZA LK TZ TG TO TV UG VU ZM".split(" "));
const euEea = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE".split(" "));
const outsideEurope = ({ nationality }: Profile): Result => {
  if (!nationality) return { state: "unknown", reason: "Add your citizenship and check any dual citizenship with the provider." };
  const excluded = euEea.has(nationality) || nationality === "CH";
  return excluded
    ? { state: "not satisfied", reason: "The citizenship entered is outside the award’s eligible group." }
    : { state: "satisfied", reason: "The citizenship entered meets this condition. Check any dual citizenship with the provider." };
};

function feeStatus(slug: string) {
  return ({ feePayingAwards, feeExemptAwards }: Profile): Result => {
    const pays = feePayingAwards?.includes(slug) ?? false;
    const exempt = feeExemptAwards?.includes(slug) ?? false;
    const requirement = "The award requires tuition fee liability for the chosen programme.";
    if (pays === exempt) return { state: "unknown", reason: pays
      ? "The profile lists conflicting fee statuses for this award. Confirm with the university."
      : requirement };
    return { state: pays ? "satisfied" : "not satisfied", reason: requirement };
  };
}

function makeRules(cycle: string, catalogueReviewedOn: string, url: string, checks: [string, Rule["evaluate"]][]): ReviewedRules {
  const evidence = { url, reviewedOn: "2026-11-27", cycle, catalogueReviewedOn };
  return { mandatory: checks.map(([label, evaluate]) => ({ label, evaluate, evidence })) };
}

const autumn = "Autumn 2027 admission";
const nordicReview = "2026-11-26";
export const feeAwards = {
  "kth-scholarship-2027": "KTH",
  "uppsala-global-scholarship-2027": "Uppsala",
  "lund-global-scholarship-2027": "Lund",
  "liu-international-scholarship-2027": "Linköping",
  "aalto-excellence-scholarship-2027": "Aalto",
  "helsinki-scholarship-programme-2027": "Helsinki",
  "tampere-tuition-scholarship-2027": "Tampere",
};

const feeCheck = (slug: keyof typeof feeAwards): [string, Rule["evaluate"]] => ["Tuition status", feeStatus(slug)];

export const expandedRules = {
  "kth-scholarship-2027": makeRules(autumn, nordicReview,
    "https://www.kth.se/en/studies/master/kth-scholarship-1.72827",
    [feeCheck("kth-scholarship-2027")]),
  "uppsala-global-scholarship-2027": makeRules(autumn, nordicReview,
    "https://www.uu.se/en/study/masters-studies/scholarships/uppsala-university-scholarships",
    [["Nationality", outsideEurope], feeCheck("uppsala-global-scholarship-2027")]),
  "lund-global-scholarship-2027": makeRules(autumn, nordicReview,
    "https://www.lunduniversity.lu.se/study/admission-degree-studies/scholarships-and-awards/lund-university-global-scholarship",
    [["Nationality", outsideEurope], feeCheck("lund-global-scholarship-2027")]),
  "liu-international-scholarship-2027": makeRules(autumn, nordicReview,
    "https://liu.se/en/article/scholarships", [feeCheck("liu-international-scholarship-2027")]),
  "aalto-excellence-scholarship-2027": makeRules(autumn, nordicReview,
    "https://www.aalto.fi/en/admission-services/scholarships-and-tuition-fees",
    [feeCheck("aalto-excellence-scholarship-2027")]),
  "helsinki-scholarship-programme-2027": makeRules(autumn, nordicReview,
    "https://www.helsinki.fi/en/admissions-and-education/apply-bachelors-and-masters-programmes/tuition-fees-and-scholarship-programme",
    [feeCheck("helsinki-scholarship-programme-2027")]),
  "tampere-tuition-scholarship-2027": makeRules(autumn, nordicReview,
    "https://www.tuni.fi/en/tau/financial-matters/tuition-fees-and-scholarships",
    [feeCheck("tampere-tuition-scholarship-2027")]),
  "daad-epos": makeRules("2027/28 course list", "2026-11-25",
    "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50076777",
    [["Work experience", ({ relevantWorkPeriods, daadApplicationDate }, today) => {
      const months = daadApplicationDate
        ? uniqueWorkMonths(relevantWorkPeriods, (daadApplicationDate < today ? daadApplicationDate : today).slice(0, 7))
        : null;
      return months != null && months >= 24
        ? { state: "satisfied", reason: "The recorded post-degree periods cover at least 24 distinct full months. Confirm dates and relevance for the chosen course before applying." }
        : { state: "unknown", reason: "Verify at least two years of related professional work after your first degree by your course’s application date." };
    }]]),
  "maeci-italian-government-grants": makeRules("2026/27", "2026-11-25",
    "https://studyinitaly.esteri.it/ListaBandi/ScaricaFileBando?ID=DAAAAMigiCmzIOivi5QBMBAAAACOlrkjR%2B1OVmrSxodtsmXGe8TVOm%2BFKJMsqu%2BAoyU1rCw4mADx1WLBoiXnictYQmgVAQ%2F9",
    [["Study location", ({ onsiteMastersStudy }) => onsiteMastersStudy == null || onsiteMastersStudy === "pending"
      ? { state: onsiteMastersStudy === "pending" ? "pending" : "unknown", reason: "Confirm that the chosen programme is attended onsite in Italy." }
      : { state: onsiteMastersStudy === "yes" ? "satisfied" : "not satisfied", reason: "The call funds onsite attendance in Italy." }]]),
  "chevening-bangladesh": makeRules("2027/28", "2026-11-25",
    "https://www.chevening.org/resource-hub/guidance/eligibility/",
    [["Return commitment", ({ cheveningReturnCommitment: commitment }) => ({
      state: commitment === "yes" ? "satisfied" : commitment === "no" ? "not satisfied" : commitment ?? "unknown",
      reason: "The award requires a commitment to return to your country of award for at least two years afterwards.",
    })]]),
  "turkiye-scholarships-graduate": makeRules("2026 graduate call", "2026-11-25",
    "https://cdnweb.turkiyeburslari.gov.tr/scholarshipsprograms",
    [["Citizenship", ({ nationality }) => ({
      state: nationality === "TR" ? "not satisfied" : "unknown",
      reason: "Current and former Turkish citizens are ineligible. Confirm that this exclusion does not apply to you.",
    })], ["Master’s academic threshold", ({ cgpa, gradingScale }) => ({
      state: gradingScale === 100 && cgpa != null ? cgpa >= 75 ? "satisfied" : "not satisfied" : "unknown",
      reason: "The general graduate threshold is 75%. The check uses only an original percentage grade. Verify any programme-specific threshold.",
    })]]),
  "maastricht-nl-high-potential": makeRules("2027/28 scholarship intake", nordicReview,
    "https://www.maastrichtuniversity.nl/studeren/toelating-inschrijving/financing-your-studies/scholarships/maastricht-university-nl-high",
    [["Age", ({ birthDate }) => !birthDate ? { state: "unknown", reason: "Add your date of birth to check the age limit." }
      : { state: birthDate >= "1991-09-02" ? "satisfied" : "not satisfied", reason: "Applicants may be at most 35 years old on 1 September 2027." }]]),
  "commonwealth-masters": makeRules("2027/28", "2026-11-25",
    "https://cscuk.fcdo.gov.uk/scholarships/commonwealth-masters-scholarships/",
    [["Citizenship or equivalent status", ({ nationality }) => ({
      state: nationality && commonwealth.has(nationality) ? "satisfied" : "unknown",
      reason: "Check citizenship or refugee status in a listed eligible country, or British Protected Person status.",
    })]]),
  "global-korea-scholarship-graduate": makeRules("2026 Bangladesh Embassy Track", "2026-11-25",
    "https://mo.dongguk.edu/resources/files/2026_KGSP-G_Application%20Guidelines%20%28English%29.pdf",
    [["Academic grade pathway", ({ cgpa, gradingScale }) => {
      const minimum = new Map([[4, 2.64], [4.3, 2.8], [4.5, 2.91], [5, 3.23]]).get(gradingScale ?? 0);
      return {
        state: minimum != null && cgpa != null && cgpa >= minimum ? "satisfied" : "unknown",
        reason: "Compare the previous degree’s original transcript with the official GPA or class-rank pathways.",
      };
    }]]),
  "stipendium-hungaricum": makeRules("2026/27", "2026-11-25",
    "https://stipendiumhungaricum.hu/wp-content/uploads/2025/10/BA_MA_OTM_Call_for_Applications_2026_27.pdf",
    [["Sending partner citizenship", () => ({
      state: "satisfied", reason: "The call lists Bangladesh as a sending partner for full-time programmes. Nomination is a separate requirement.",
    })]]),
  "eth-zurich-esop": makeRules("Autumn 2027 entry", nordicReview,
    "https://ethz.ch/students/en/studies/financial/scholarships/excellencescholarship.html/",
    [["Prior master’s", ({ ethMastersEnrolledOrCompleted: masters }) => ({
      state: masters === "yes" ? "not satisfied" : masters === "no" ? "satisfied" : masters ?? "unknown",
      reason: "ETH excludes applicants already enrolled in a master’s or holding a master’s degree.",
    })]]),
  "kaust-fellowship": makeRules("Fall 2027 — Round 2", "2026-11-25",
    "https://admissions.kaust.edu.sa/how-to-apply/entry-requirements",
    [["Minimum CGPA", ({ cgpa, gradingScale }) => ({
      state: gradingScale === 4 && cgpa != null ? cgpa >= 3 ? "satisfied" : "not satisfied" : "unknown",
      reason: "KAUST publishes a 3.0 minimum on a 4-point scale or equivalent. Confirm other grading scales with KAUST.",
    })]]),
  "mbzuai-msc-funding": makeRules("Fall 2027 — MSc Artificial Intelligence", "2026-11-25",
    "https://mbzuai.ac.ae/admissions/graduate-masters-admissions",
    [["Minimum CGPA floor", ({ cgpa, gradingScale }) => gradingScale !== 4 || cgpa == null
      ? { state: "unknown", reason: "Check the MSc programme’s threshold and any official grade equivalence." }
      : cgpa < 3
        ? { state: "not satisfied", reason: "The published graduate thresholds start at 3.0 on the original 4.0 scale." }
        : { state: "unknown", reason: "Verify the specific programme threshold and degree recognition with MBZUAI." }]]),
};

// Periods are half-open and include only full months the applicant has confirmed.
export function uniqueWorkMonths(periods: Profile["relevantWorkPeriods"], beforeMonth: string) {
  if (!periods?.length) return null;
  const months = new Set<number>();
  const ordinal = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5));
  const cutoff = ordinal(beforeMonth);
  for (const { start, end } of periods) {
    for (let month = ordinal(start); month < Math.min(ordinal(end), cutoff); month++) months.add(month);
  }
  return months.size;
}
