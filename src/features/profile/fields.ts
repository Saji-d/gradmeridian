import { feeAwards } from "./eligibility-rules";
import type { Profile } from "./profile";

type Field = {
  name: keyof Omit<Profile, "publications" | "tuitionBudget" | "relevantWorkPeriods" | "feePayingAwards" | "feeExemptAwards">;
  label: string;
  kind?: "list" | "number" | "country" | "band" | "progress" | "choice" | "date";
};

export const fieldGroups: { title: string; country?: string; fields: Field[] }[] = [
  { title: "Identity and education", fields: [
    { name: "nationality", label: "Nationality", kind: "country" },
    { name: "residenceCountry", label: "Country of residence", kind: "country" },
    { name: "educationalBackground", label: "Educational background", kind: "list" },
    { name: "university", label: "University" },
    { name: "bachelorDegree", label: "Bachelor’s degree" },
    { name: "academicDiscipline", label: "Academic discipline" },
    { name: "cgpa", label: "CGPA", kind: "number" },
    { name: "gradingScale", label: "Original grading scale maximum", kind: "number" },
    { name: "graduationYear", label: "Graduation year", kind: "number" },
    { name: "academicAchievements", label: "Academic achievements", kind: "list" },
  ] },
  { title: "Work and skills", fields: [
    { name: "employmentHistory", label: "Employment history", kind: "list" },
    { name: "experienceMonths", label: "Professional experience in months", kind: "number" },
    { name: "technicalSkills", label: "Technical skills", kind: "list" },
    { name: "programmingLanguages", label: "Programming languages", kind: "list" },
    { name: "professionalProjects", label: "Professional projects", kind: "list" },
    { name: "personalProjects", label: "Personal projects", kind: "list" },
  ] },
  { title: "Research and activities", fields: [
    { name: "researchExperience", label: "Research experience", kind: "list" },
    { name: "certifications", label: "Certifications", kind: "list" },
    { name: "extracurricularActivities", label: "Extracurricular activities", kind: "list" },
    { name: "leadershipActivities", label: "Leadership activities", kind: "list" },
  ] },
  { title: "English proficiency", fields: [
    { name: "englishProficiency", label: "English proficiency status", kind: "progress" },
    { name: "ieltsOverall", label: "IELTS overall band", kind: "band" },
    { name: "ieltsListening", label: "IELTS listening", kind: "band" },
    { name: "ieltsReading", label: "IELTS reading", kind: "band" },
    { name: "ieltsWriting", label: "IELTS writing", kind: "band" },
    { name: "ieltsSpeaking", label: "IELTS speaking", kind: "band" },
  ] },
  { title: "Study goals", fields: [
    { name: "preferredDisciplines", label: "Preferred academic disciplines", kind: "list" },
    { name: "preferredSpecialisation", label: "Preferred specialisation" },
    { name: "targetIntake", label: "Target intake" },
    { name: "comparisonCurrency", label: "Comparison currency" },
    { name: "timeZone", label: "Time zone" },
    { name: "fundingPreferences", label: "Funding preferences", kind: "list" },
    { name: "careerInterests", label: "Career interests", kind: "list" },
    { name: "plannedApplicationCountry", label: "Country you plan to apply from", kind: "country" },
    { name: "cambridgeInternationalFeeStatus", label: "Has Cambridge classified you at the international tuition fee rate?", kind: "choice" },
    { name: "birthDate", label: "Date of birth (optional for age checks)", kind: "date" },
    { name: "ethMastersEnrolledOrCompleted", label: "For ETH ESOP, are you already enrolled in a master’s or do you hold one?", kind: "choice" },
    { name: "daadApplicationDate", label: "DAAD EPOS application date for your chosen course", kind: "date" },
    { name: "cheveningReturnCommitment", label: "For Chevening, can you commit to returning to your country of award for two years?", kind: "choice" },
    { name: "onsiteMastersStudy", label: "For MAECI, will you attend the chosen master’s programme onsite in Italy?", kind: "choice" },
  ] },
  { title: "Australia Awards Bangladesh", country: "BD", fields: [
    { name: "allDegreesCompletedInBangladesh", label: "All degrees completed in Bangladesh", kind: "choice" },
    { name: "ugcRecognizedDegree", label: "At least one degree from a university recognized by the Bangladesh University Grants Commission", kind: "choice" },
    { name: "relevantFullTimeExperienceMonths", label: "Relevant, consistent full-time work in months, excluding overlap", kind: "number" },
    { name: "courseBuildsOnPriorStudy", label: "Proposed course builds on prior study", kind: "choice" },
  ] },
];

export function formText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function profileFromForm(form: FormData) {
  const values = Object.fromEntries(fieldGroups.flatMap(({ fields }) => fields.map(({ name, kind }) => {
    const value = formText(form, name);
    const parsed = !value ? null
      : kind === "list" ? value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
      : kind === "number" || kind === "band" ? Number(value)
      : value;
    return [name, parsed];
  })));
  const relevantWorkPeriods = formText(form, "relevantWorkPeriods").split(/\r?\n/).filter((line) => line.trim())
    .map((line) => {
      const [start, end, extra] = line.trim().split(/\s+/);
      return { start, end: extra ? "" : end };
    });
  const feePayingAwards = Object.keys(feeAwards).filter((slug) => form.get(slug) === "paying");
  const feeExemptAwards = Object.keys(feeAwards).filter((slug) => form.get(slug) === "exempt");
  const publicationLines = formText(form, "publications").split(/\r?\n/).filter((line) => line.trim());
  const publications = publicationLines.map((line) => {
    const separator = line.indexOf("|");
    return separator < 0 ? { title: line, status: null } :
      { title: line.slice(separator + 1), status: line.slice(0, separator).trim() || null };
  });
  const budget = formText(form, "budgetAmount");
  const currency = formText(form, "budgetCurrency");
  const tuitionBudget = budget || currency ? { amount: budget ? Number(budget) : null, currency } : null;
  return { ...values, relevantWorkPeriods: relevantWorkPeriods.length ? relevantWorkPeriods : null,
    feePayingAwards: feePayingAwards.length ? feePayingAwards : null, feeExemptAwards: feeExemptAwards.length ? feeExemptAwards : null,
    publications: publications.length ? publications : null, tuitionBudget };
}
