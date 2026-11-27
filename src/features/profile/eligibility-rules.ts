import type { Profile } from "./profile";

export type State = "satisfied" | "not satisfied" | "unknown" | "pending" | "not applicable";
export type Result = { state: State; reason: string };
export type Evidence = { url: string; reviewedOn: string; cycle: string; catalogueReviewedOn?: string };
export type Rule = { label: string; evidence: Evidence; evaluate: (profile: Profile, today: string) => Result; unverifiable?: true };
export type Factor = Rule & { weight: number };
export type ReviewedRules = { mandatory: Rule[]; alignment?: Factor[] };

const commonwealth = new Set("BD BZ BW DM SZ FJ GA GM GH GD GY IN JM KE KI LS MW MY MV MU MS MZ NA NR NG PK PG RW SH LC VC WS SL SB ZA LK TZ TG TO TV UG VU ZM".split(" "));
const africa = new Set("DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW".split(" "));
const siCountries = new Set("AM AZ BD BY BO BR CO EC EG ET GE GT ID IQ JO KE LR MY MX MD MA NG PE PH RW SN ZA TZ TH UG UA UZ VN ZM".split(" "));
const siWomenCountries = new Set("BD ID KE MY NG PH RW ZA TH VN".split(" "));
function nationalityIn(countries: Set<string>, eligible: string, excluded: string): Rule["evaluate"] {
  return ({ nationality }) => !nationality
    ? { state: "unknown", reason: "Add your citizenship to check this condition." }
    : countries.has(nationality)
      ? { state: "satisfied", reason: eligible }
      : { state: "not satisfied", reason: excluded };
}
const euEeaSwitzerland = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH".split(" "));
const outsideEurope = ({ nationality }: Profile): Result => {
  if (!nationality) return { state: "unknown", reason: "Add your citizenship and check any dual citizenship with the provider." };
  return euEeaSwitzerland.has(nationality)
    ? { state: "not satisfied", reason: "The citizenship entered is outside the award’s eligible group." }
    : { state: "satisfied", reason: "The citizenship entered meets this condition. Check any dual citizenship with the provider." };
};

const lundCycleUnconfirmed = (): Result => ({
  state: "unknown", reason: "Lund lists standing citizenship and fee requirements. Verify their application to the autumn 2027 call.",
});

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

function makeRules(cycle: string, catalogueReviewedOn: string, url: string, checks: [string, Rule["evaluate"], true?][]): ReviewedRules {
  const evidence = { url, reviewedOn: "2026-11-27", cycle, catalogueReviewedOn };
  return { mandatory: checks.map(([label, evaluate, unverifiable]) => ({ label, evaluate, evidence, unverifiable })) };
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
  "swedish-institute-global-professionals-2027": "Swedish Institute (Global Professionals)",
  "si-pioneering-women-stem-2027": "Swedish Institute (Women in STEM)",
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
    [["Nationality", lundCycleUnconfirmed, true], ["Tuition status", lundCycleUnconfirmed, true]]),
  "liu-international-scholarship-2027": makeRules(autumn, nordicReview,
    "https://liu.se/en/article/scholarships", [feeCheck("liu-international-scholarship-2027"),
      ["Academic minimum", ({ cgpa, gradingScale }) => gradingScale !== 4 || cgpa == null
        ? { state: "unknown", reason: "Check LiU’s 3.5/4.0 GPA or first or high second class degree minimum against your transcript." }
        : cgpa >= 3.5
          ? { state: "satisfied", reason: "The recorded CGPA meets LiU’s 3.5 minimum on a 4.0 scale." }
          : { state: "unknown", reason: "A 4.0 CGPA below 3.5 may still meet LiU’s first or high second class degree alternative. Verify with LiU." }]]),
  "aalto-excellence-scholarship-2027": makeRules(autumn, nordicReview,
    "https://www.aalto.fi/en/admission-services/scholarships-and-tuition-fees",
    [feeCheck("aalto-excellence-scholarship-2027")]),
  "helsinki-scholarship-programme-2027": makeRules(autumn, nordicReview,
    "https://www.helsinki.fi/en/admissions-and-education/apply-bachelors-and-masters-programmes/tuition-fees-and-scholarship-programme",
    [feeCheck("helsinki-scholarship-programme-2027")]),
  "tampere-tuition-scholarship-2027": makeRules(autumn, nordicReview,
    "https://www.tuni.fi/en/tau/financial-matters/tuition-fees-and-scholarships",
    [feeCheck("tampere-tuition-scholarship-2027")]),
  "swedish-institute-global-professionals-2027": makeRules("Autumn 2027 / 2027-28", "2026-11-26",
    "https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/",
    [["Citizenship and public-sector exclusion", (profile, today) => {
      if (profile.nationality === "BY" || profile.nationality === "GE") {
        return { state: "unknown", reason: "The country is listed. SI excludes public-sector employees in Belarus and Georgia." };
      }
      return nationalityIn(siCountries, "The citizenship entered is on SI’s list for this call.",
        "The citizenship entered is outside the 34 listed countries.")(profile, today);
    }],
    feeCheck("swedish-institute-global-professionals-2027")]),
  "si-pioneering-women-stem-2027": makeRules("Autumn 2027 / 2027-28", "2026-11-26",
    "https://si.se/en/apply/scholarships/pioneeringwomeninstem/",
    [["Citizenship", nationalityIn(siWomenCountries,
      "The citizenship entered is on SI’s list. The call is for women applicants. Confirm that condition with SI.",
      "The call lists 10 eligible countries; the citizenship entered is not among them.")],
    feeCheck("si-pioneering-women-stem-2027")]),
  "france-excellence-eiffel": makeRules("2027 institutional campaign", "2026-11-26",
    "https://www.utoulouse.fr/medias/fichier/guide-depot-candidatures-eiffel-2027-v2_1791366925144?ID_FICHE=1144462&INLINE=FALSE",
    [["Nationality", ({ nationality }) => !nationality
      ? { state: "unknown", reason: "Add your citizenship to check this condition." }
      : nationality === "FR"
        ? { state: "not satisfied", reason: "The call is for foreign students; French candidates are not eligible." }
        : { state: "unknown", reason: "The call excludes anyone who also has French citizenship. Confirm all citizenships with the nominating institution." }],
    ["Master’s age limit", ({ birthDate }) => ({
      state: !birthDate ? "unknown" : birthDate >= "1997-04-01" ? "satisfied" : "not satisfied",
      reason: "The 2027 master’s call requires a date of birth on or after 1 April 1997.",
    })]]),
  "gates-cambridge-international": makeRules("2027/28", "2026-11-25",
    "https://www.student-funding.cam.ac.uk/fund/gates-cambridge-scholarship-2026",
    [["Nationality", ({ nationality, residenceCountry }) => {
      if (!nationality) return { state: "unknown", reason: "Add your citizenship to check the round condition." };
      if (nationality === "GB") return { state: "not satisfied", reason: "The award is for applicants from outside the UK." };
      if (nationality === "US") return residenceCountry === "US"
        ? { state: "not applicable", reason: "US citizens resident in the US apply through the separate Gates Cambridge US round." }
        : residenceCountry
          ? { state: "satisfied", reason: "US citizens residing outside the US apply in the international round." }
          : { state: "unknown", reason: "Add your residence country to determine the Gates Cambridge round." };
      return { state: "satisfied", reason: "The citizenship entered meets the international-round citizenship condition." };
    }]]),
  "cambridge-trust-international-masters": makeRules("2027/28", "2026-11-25",
    "https://www.cambridgetrust.org/scholarship/cambridge-masters-studentship-international/",
    [["Fee status", ({ cambridgeInternationalFeeStatus: status }) => ({
      state: status === "yes" ? "satisfied" : status === "no" ? "not satisfied" : status ?? "unknown",
      reason: "Cambridge must classify the applicant at the international fee rate for this studentship.",
    })]]),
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
      : { state: onsiteMastersStudy === "yes" ? "satisfied" : "not satisfied", reason: "The call funds onsite attendance in Italy." }],
    ["Age", ({ birthDate }) => !birthDate
      ? { state: "unknown", reason: "Add your date of birth to check the age limit." }
      : birthDate >= "1997-03-27" && birthDate <= "2008-03-26"
        ? { state: "satisfied", reason: "The recorded birth date meets the age requirement for new master’s applicants by 26 March 2026." }
        : { state: "unknown", reason: "Confirm the programme level and renewal status. The age limits differ by award type and some renewals are exempt." }]]),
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
    })], ["Master’s academic threshold", ({ cgpa, gradingScale }) => {
      if (gradingScale !== 100 || cgpa == null) {
        return { state: "unknown", reason: "The general graduate threshold is 75%, and health sciences require 90%. The check uses only an original percentage grade." };
      }
      if (cgpa < 75) return { state: "not satisfied", reason: "The recorded percentage is below the 75% general graduate threshold." };
      if (cgpa < 90) return { state: "unknown", reason: "The general graduate threshold is 75%, but health sciences require 90%. Verify the threshold for your chosen programme." };
      return { state: "satisfied", reason: "The recorded percentage meets both the 75% general and 90% health sciences thresholds." };
    }]]),
  "maastricht-nl-high-potential": makeRules("2027/28 scholarship intake", nordicReview,
    "https://www.maastrichtuniversity.nl/studeren/toelating-inschrijving/financing-your-studies/scholarships/maastricht-university-nl-high",
    [["Age", ({ birthDate }) => !birthDate ? { state: "unknown", reason: "Add your date of birth to check the age limit." }
      : { state: birthDate >= "1991-09-02" ? "satisfied" : "not satisfied", reason: "Applicants may be at most 35 years old on 1 September 2027." }],
    ["Academic minimum", ({ cgpa, gradingScale }) => {
      const minimum = new Map([[4, 3], [10, 7.5], [100, 75]]).get(gradingScale ?? 0);
      if (minimum == null || cgpa == null) return { state: "unknown", reason: "The call requires a 7.5/10 GPA, equivalent to 75% or 3/4. Confirm the official conversion for your grading system." };
      return { state: cgpa >= minimum ? "satisfied" : "not satisfied",
        reason: "The call requires a 7.5/10 GPA, equivalent to 75% or 3/4 on the recorded scale." };
    }]]),
  "commonwealth-masters": makeRules("2027/28", "2026-11-25",
    "https://cscuk.fcdo.gov.uk/scholarships/commonwealth-masters-scholarships/",
    [["Citizenship or equivalent status", ({ nationality }) => ({
      state: nationality && commonwealth.has(nationality) ? "satisfied" : "unknown",
      reason: "Check citizenship or refugee status in a listed eligible country, or British Protected Person status.",
    })]]),
  "global-korea-scholarship-graduate": makeRules("2026 Bangladesh Embassy Track", "2026-11-25",
    "https://www.studyinkorea.go.kr/en/plan/gksNoticeRead.do?bbsId=BBSMSTR_000000000461&nttId=4420",
    [["Academic grade pathway", ({ cgpa, gradingScale }) => {
      const minimum = new Map([[4, 2.64], [4.3, 2.8], [4.5, 2.91], [5, 3.23]]).get(gradingScale ?? 0);
      return {
        state: minimum != null && cgpa != null && cgpa >= minimum ? "satisfied" : "unknown",
        reason: "Compare the previous degree’s original transcript with the official GPA or class-rank pathways.",
      };
    }], ["Age", ({ birthDate }) => !birthDate
      ? { state: "unknown", reason: "Add your date of birth to check the age limit." }
      : { state: birthDate >= "1986-09-02" ? "satisfied" : birthDate >= "1981-09-02" ? "unknown" : "not satisfied",
        reason: "The 2026 call requires applicants under 40, born after 1 September 1986. Current academic professors in eligible ODA countries can qualify if born after 1 September 1981." }]]),
  "stipendium-hungaricum": makeRules("2026/27", "2026-11-25",
    "https://stipendiumhungaricum.hu/wp-content/uploads/2025/10/BA_MA_OTM_Call_for_Applications_2026_27.pdf",
    [["Sending partner citizenship", ({ nationality }) => ({
      state: nationality === "BD" ? "satisfied" : "unknown", reason: "The call lists Bangladesh as a sending partner for full-time programmes. Nomination is a separate requirement.",
    })]]),
  "eth-zurich-esop": makeRules("Autumn 2027 entry", nordicReview,
    "https://ethz.ch/students/en/studies/financial/scholarships/excellencescholarship.html/",
    [["Prior master’s", ({ ethMastersEnrolledOrCompleted: masters }) => ({
      state: masters === "no" ? "satisfied" : masters === "pending" ? "pending" : "unknown",
      reason: "ETH excludes applicants with a master’s degree or current ETH master’s enrolment. Confirm enrolment elsewhere with ETH.",
    })]]),
  "kaust-fellowship": makeRules("Fall 2027 — Round 2", "2026-11-25",
    "https://admissions.kaust.edu.sa/how-to-apply/entry-requirements",
    [["Minimum CGPA", ({ cgpa, gradingScale }) => ({
      state: gradingScale === 4 && cgpa != null ? cgpa >= 3 ? "satisfied" : "not satisfied" : "unknown",
      reason: "KAUST publishes a 3.0 minimum on a 4-point scale or equivalent. Confirm other grading scales with KAUST.",
    })]]),
  "ubc-mastercard-foundation-scholars": makeRules("Winter 2027 intake", "2026-11-25",
    "https://mastercardfdn.scholars.ubc.ca/graduate-admissions/graduate-admissions-2/",
    [["Citizenship or refugee status", ({ nationality }) => !nationality
      ? { state: "unknown", reason: "Add your citizenship to check the African-country condition." }
      : africa.has(nationality)
        ? { state: "satisfied", reason: "The citizenship entered is an African country. Confirm the listed programme and any refugee-status route with UBC." }
        : { state: "unknown", reason: "The call is for citizens or refugees of an African country. Confirm any refugee status with UBC." }],
    ["Age", () => ({
      state: "unknown",
      reason: "UBC lists both a 1990 birth-year cutoff and age 35 at application. Ask UBC which applies to the Winter 2027 intake.",
    }), true]]),
  "mbzuai-msc-funding": makeRules("Fall 2027 — MSc Artificial Intelligence", "2026-11-25",
    "https://mbzuai.ac.ae/academics/msc-programs/masters-in-artificial-intelligence",
    [["Minimum CGPA floor", ({ cgpa, gradingScale }) => ({
      state: gradingScale === 4 && cgpa != null ? cgpa >= 3 ? "satisfied" : "not satisfied" : "unknown",
      reason: "The research MSc in Artificial Intelligence requires a 3.0 GPA on a 4-point scale or equivalent. Confirm other scales with MBZUAI.",
    })]]),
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
