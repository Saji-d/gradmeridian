import { z } from "zod";
import { countryCode, date, record, slug, str, url } from "./catalog-schema.ts";

export const disciplines = [
  "Computer Science", "Computer Engineering", "Software Engineering", "Artificial Intelligence",
  "Machine Learning", "Data Science", "Data Engineering", "Cybersecurity", "Information Technology",
  "Information Systems", "Cloud Computing", "Distributed Systems", "Computer Networks",
  "Network Engineering", "Robotics", "Human-Computer Interaction", "Computer Vision",
  "Natural Language Processing", "Computational Science", "Business Analytics",
  "Digital Transformation", "Technology Management", "Health Informatics", "Interdisciplinary",
] as const;

const ranking = z.object({
  license: z.literal("link-only"), rank: z.null(),
  provider: str, edition: str, year: z.number().int().positive().nullable(), category: str.nullable(),
  url, verifiedOn: date, licenseUrl: url, basis: str,
});

const university = z.object({
  ...record, verifiedOn: date, countryCode, city: str.nullable(), website: url,
  admissionsUrl: url.nullable(), fundingUrl: url.nullable(), rorId: url.nullable(),
  rankings: z.array(ranking), scholarshipSlugs: z.array(slug),
});

const program = z.object({
  ...record, verifiedOn: date, universitySlug: slug, degree: str.nullable(),
  discipline: z.enum(disciplines), durationMonths: z.number().int().positive().nullable(),
  credits: z.number().positive().nullable(), language: str.nullable(), englishRequirement: str.nullable(),
  tuitionNote: str.nullable(), deadlineNote: str.nullable(), url,
  academicRequirement: str.nullable().optional(), applicationFeeNote: str.nullable().optional(),
  documentsNote: str.nullable().optional(), researchNote: str.nullable().optional(),
  applicationUrl: url.nullable().optional(), scholarshipSlugs: z.array(slug).optional(),
});

export const academicCatalog = z.object({
  verifiedOn: date, universities: z.array(university), programs: z.array(program),
}).superRefine(({ universities, programs }, ctx) => {
  const universitySlugs = new Set(universities.map(({ slug }) => slug));
  if (universitySlugs.size !== universities.length) ctx.addIssue({ code: "custom", message: "Duplicate university slug" });
  if (new Set(programs.map(({ slug }) => slug)).size !== programs.length) ctx.addIssue({ code: "custom", message: "Duplicate programme slug" });
  if (programs.some(({ universitySlug }) => !universitySlugs.has(universitySlug))) {
    ctx.addIssue({ code: "custom", message: "Unknown programme university" });
  }
});

export type AcademicCatalog = z.infer<typeof academicCatalog>;
