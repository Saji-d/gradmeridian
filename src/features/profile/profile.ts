import { z } from "zod";

const text = z.string().trim().min(1).max(300).regex(/^[^\r\n]+$/);
const entries = z.array(text).max(30).nullish();
const country = z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/);
const countries = z.array(country).max(60).transform((codes) => [...new Set(codes)]);
const band = z.number().min(0).max(9).multipleOf(0.5).nullish();
const progress = z.enum(["completed", "pending"]).nullish();
const currency = z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/);
const timeZone = z.string().trim().max(64).refine((value) => {
  try {
    return Boolean(new Intl.DateTimeFormat("en", { timeZone: value }));
  } catch {
    return false;
  }
});

// Editable starting points for a visitor in Bangladesh. Neither is saved until the visitor saves.
export const defaultExcludedCountries = ["IN", "PK", "LK", "BT", "NP", "AF"];
export const bangladeshProfile = { nationality: "BD", residenceCountry: "BD" };
export const ownerDefaults = { ...bangladeshProfile, timeZone: "Asia/Dhaka", comparisonCurrency: "BDT" };

export function isCountryCode(code: string) {
  return /^[A-Z]{2}$/.test(code) && code !== "ZZ" &&
    new Intl.DisplayNames(["en"], { type: "region", fallback: "none" }).of(code) !== undefined;
}

export const preferencesSchema = z.strictObject({
  includedCountries: countries.default([]),
  excludedCountries: countries.default([]),
  prioritizedCountries: countries.default([]),
});

export const profileSchema = z.strictObject({
  nationality: country.nullish(),
  ethMastersEnrolledOrCompleted: z.enum(["yes", "no", "pending"]).nullish(),
  daadApplicationDate: z.iso.date().nullish(),
  cheveningReturnCommitment: z.enum(["yes", "no", "pending"]).nullish(),
  birthDate: z.iso.date().nullish(),
  onsiteMastersStudy: z.enum(["yes", "no", "pending"]).nullish(),
  cambridgeInternationalFeeStatus: z.enum(["yes", "no", "pending"]).nullish(),
  feePayingAwards: entries,
  feeExemptAwards: entries,
  relevantWorkPeriods: z.array(z.strictObject({
    start: z.string().regex(/^(19|20|21)\d{2}-(0[1-9]|1[0-2])$/),
    end: z.string().regex(/^(19|20|21)\d{2}-(0[1-9]|1[0-2])$/),
  }).refine(({ start, end }) => start < end, "The end month must follow the start month.")).max(30).nullish(),
  residenceCountry: country.nullish(),
  educationalBackground: entries,
  university: text.nullish(),
  bachelorDegree: text.nullish(),
  academicDiscipline: text.nullish(),
  cgpa: z.number().min(0).max(1000).nullish(),
  gradingScale: z.number().positive().max(1000).nullish(),
  graduationYear: z.number().int().min(1900).max(2150).nullish(),
  academicAchievements: entries,
  employmentHistory: entries,
  experienceMonths: z.number().int().min(0).max(1200).nullish(),
  technicalSkills: entries,
  programmingLanguages: entries,
  professionalProjects: entries,
  personalProjects: entries,
  researchExperience: entries,
  publications: z.array(z.strictObject({
    title: text,
    status: z.enum(["planned", "submitted", "under-review", "accepted", "published"]).nullable(),
  })).max(30).nullish(),
  certifications: entries,
  extracurricularActivities: entries,
  leadershipActivities: entries,
  ieltsOverall: band,
  ieltsListening: band,
  ieltsReading: band,
  ieltsWriting: band,
  ieltsSpeaking: band,
  englishProficiency: progress,
  preferredDisciplines: entries,
  targetIntake: text.nullish(),
  fundingPreferences: entries,
  tuitionBudget: z.strictObject({
    amount: z.number().min(0).max(1e9),
    currency,
  }).nullish(),
  careerInterests: entries,
  allDegreesCompletedInBangladesh: z.enum(["yes", "no", "pending"]).nullish(),
  ugcRecognizedDegree: z.enum(["yes", "no", "pending"]).nullish(),
  plannedApplicationCountry: country.nullish(),
  relevantFullTimeExperienceMonths: z.number().int().min(0).max(1200).nullish(),
  courseBuildsOnPriorStudy: z.enum(["yes", "no", "pending"]).nullish(),
  timeZone: timeZone.nullish(),
  comparisonCurrency: currency.nullish(),
  preferredSpecialisation: text.nullish(),
}).superRefine((profile, context) => {
  if (profile.cgpa != null && profile.gradingScale != null && profile.cgpa > profile.gradingScale) {
    context.addIssue({ code: "custom", path: ["cgpa"], message: "CGPA exceeds its original scale." });
  }
});

// Version 2 adds timeZone, comparisonCurrency and preferredSpecialisation. Version 1 files stay valid.
export const profileImportSchema = z.strictObject({
  version: z.union([z.literal(1), z.literal(2)]),
  profile: profileSchema,
  preferences: preferencesSchema.optional(),
});

export type Profile = z.infer<typeof profileSchema>;
export type Preferences = z.infer<typeof preferencesSchema>;
export function hasProfile(profile?: Profile): profile is Profile {
  return profile != null && Object.values(profile).some((value) => value != null &&
    (!Array.isArray(value) || value.length > 0));
}

export const maxImportBytes = 1024 * 1024;
