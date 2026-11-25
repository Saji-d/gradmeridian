import { z } from "zod";
import { countryCode, date, record, slug, str, url } from "./catalog-schema.ts";

const texts = z.array(str);
const detail = { label: str, detail: str };
const scholarship = z.object({
  ...record, verifiedOn: date, provider: str, providerType: str, countryCode, degreeLevels: texts,
  fields: texts, fundingType: str.nullable(), tuitionCoveragePct: z.number().min(0).max(100).nullable(),
  benefits: z.array(z.object(detail)), bangladeshEligibility: str.nullable(),
  eligibility: z.array(z.object({ ...detail, mandatory: z.boolean().nullable() })),
  english: str.nullable(), documents: texts,
  cycle: z.object({ label: str, opens: date.nullable(), closes: date.nullable(), notes: str, academicYear: str.nullable(), intake: str.nullable(), confirmedClosed: z.boolean() }).nullable(),
  summary: str, officialUrl: url, applicationUrl: url.nullable(), applicationProcedure: str.nullable(), applicationFee: str.nullable(), status: str, missing: texts,
});

export const scholarshipCatalog = z.object({ verifiedOn: date.nullable(), items: z.array(scholarship), matchedSlugs: z.array(slug).optional() }).superRefine(({ items, verifiedOn }, context) => {
  if (items.length && !verifiedOn) context.addIssue({ code: "custom", path: ["verifiedOn"], message: "Published records require a catalogue date" });
  const slugs = new Set<string>();
  for (const [index, item] of items.entries()) {
    if (slugs.has(item.slug)) context.addIssue({ code: "custom", path: ["items", index, "slug"], message: "Duplicate scholarship slug" });
    slugs.add(item.slug);
    if (item.cycle?.opens && item.cycle.closes && item.cycle.opens > item.cycle.closes) {
      context.addIssue({ code: "custom", path: ["items", index, "cycle"], message: "Opening date follows closing date" });
    }
  }
});
export type Scholarship = z.infer<typeof scholarship>;
