import { z } from "zod";
import { countryCode, date, record, slug, sources, str, url } from "./catalog-schema";
import { scholarshipCatalog, type Scholarship } from "./scholarship-schema";
import scholarshipData from "../../data/seeds/scholarships.json";
import countryData from "../../data/seeds/countries.json";
import universityData from "../../data/seeds/universities.json";
import programData from "../../data/seeds/programs.json";
import formatData from "../../data/seeds/ielts-format.json";
import resourceData from "../../data/seeds/ielts-resources.json";
import mockData from "../../data/seeds/ielts-mock-tests.json";

const texts = z.array(str);
const minutes = z.number().int().positive().nullable();

function catalog<T extends z.ZodType>(schema: T, data: unknown) {
  return z.object({ verifiedOn: date, items: z.array(schema) }).parse(data);
}

export const scholarships = scholarshipCatalog.parse(scholarshipData);
export const countries = catalog(z.object({
  ...record, code: countryCode, region: str, overview: str, officialEducationUrl: url, immigrationUrl: url,
}), countryData);
export const universities = catalog(z.object({
  ...record, countryCode, city: str, website: url, admissionsUrl: url, fundingUrl: url, rorId: url,
  rankings: z.array(z.never()),
}), universityData);
export const programs = catalog(z.object({
  ...record, universitySlug: slug, degree: str, discipline: str, durationMonths: minutes,
  credits: z.number().positive(), language: str.nullable(), englishRequirement: str.nullable(),
  tuitionNote: str.nullable(), deadlineNote: str.nullable(), url,
}), programData);

const skill = z.enum(["listening", "reading", "writing", "speaking"]);
const provider = { id: slug, name: str, provider: str, official: z.boolean(), url, variant: str, access: str };
export const resources = catalog(z.object({
  ...provider, module: str, category: str, level: str, registrationRequired: z.boolean().nullable(),
  restrictions: str.nullable(), description: str, outcome: str,
}), resourceData);
export const mocks = catalog(z.object({
  ...provider, modules: z.array(skill).min(1), durationMinutes: minutes, registrationRequired: z.boolean(),
  scoring: str, explanations: str.nullable(),
}), mockData);
export const format = z.object({
  verifiedOn: date, sources, notes: texts,
  modules: z.array(z.object({ module: skill, durationMinutes: minutes, structure: texts,
    questionTypes: texts, scoringNotes: str })),
  bandScale: z.array(z.object({ band: z.number().int().min(0).max(9), label: str })),
}).parse(formatData);

export function destination(code: string) {
  return countries.items.find((country) => country.code === code)?.name
    ?? new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
}

export function humanize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ");
}

export { formatDate } from "./format-date";

export function upcomingDeadlines(today: string, items: Scholarship[] = scholarships.items) {
  return items.flatMap((item) => {
    const deadline = item.cycle?.closes;
    return deadline && !item.cycle?.confirmedClosed && deadline >= today ? [{ item, deadline }] : [];
  }).sort((a, b) => a.deadline.localeCompare(b.deadline));
}
