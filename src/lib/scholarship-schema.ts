import { z } from "zod";
import { countryCode, date, record, str, url } from "./catalog-schema.ts";
import { zonedInstant } from "./format-date.ts";

const texts = z.array(str);

function isTimeZone(value: string) {
  try {
    return Boolean(new Intl.DateTimeFormat("en", { timeZone: value }));
  } catch {
    return false;
  }
}

function hasUniqueClosingInstant(cycle: { closes: string | null; closesTime?: string | null; timeZone?: string | null }) {
  if (!cycle.closesTime) return true;
  if (!cycle.closes || !cycle.timeZone) return false;
  try {
    zonedInstant(cycle.closes, cycle.closesTime, cycle.timeZone);
    return true;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}
const detail = { label: str, detail: str };
const scholarship = z.object({
  ...record, verifiedOn: date, provider: str, providerType: str, countryCode, degreeLevels: texts,
  fields: texts, fundingType: str.nullable(), tuitionCoveragePct: z.number().min(0).max(100).nullable(),
  benefits: z.array(z.object(detail)), bangladeshEligibility: str.nullable(),
  eligibility: z.array(z.object({ ...detail, mandatory: z.boolean().nullable() })),
  english: str.nullable(), documents: texts,
  cycle: z.object({
    label: str, opens: date.nullable(), closes: date.nullable(), notes: str, academicYear: str.nullable(),
    intake: str.nullable(), confirmedClosed: z.boolean(),
    // Recorded only when the provider publishes them.
    closesTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullish(),
    timeZone: str.refine(isTimeZone, "Unknown time zone").nullish(),
    tentative: z.boolean().nullish(),
  }).refine((cycle) => hasUniqueClosingInstant(cycle), "A closing time needs a unique date and zone")
    .nullable(),
  summary: str, officialUrl: url, applicationUrl: url.nullable(), applicationProcedure: str.nullable(), applicationFee: str.nullable(), status: str, missing: texts,
});

export const scholarshipCatalog = z.object({ verifiedOn: date.nullable(), items: z.array(scholarship) }).superRefine(({ items, verifiedOn }, context) => {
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
