import { z } from "zod";
import { countryCode, date, str, url } from "./catalog-schema.ts";

// What officials publish about taking a spouse to a master's. Immigration only: it says nothing about scholarship money.
const source = url.nullable();
const claim = <T extends [string, ...string[]]>(values: T) =>
  z.object({ status: z.enum(values), summary: str, sourceUrl: source })
    .refine(({ status, sourceUrl }) => status === "unknown" || Boolean(sourceUrl), "A stated answer needs its source");
const cited = z.object({ text: str, sourceUrl: url });
const applies = z.enum(["student", "spouse", "both"]);
const upcomingRestriction = z.object({
  status: z.enum(["passed-not-in-force", "proposed"]),
  effectiveDate: date.nullable(),
  text: str,
  sourceUrl: url,
}).nullable().default(null);

export const familyRecord = z.object({
  code: countryCode,
  reviewedOn: date,
  /** Whether the three headline answers were checked against the official pages a second time. */
  secondCheck: z.boolean(),
  // "exception": an ordinary taught master's does not qualify; only named kinds of student do.
  spouseVisa: claim(["yes", "conditional", "exception", "no", "unknown"]),
  together: claim(["yes", "conditional", "no", "unknown"]),
  workRights: claim(["full", "limited", "permit-required", "none", "unknown"]),
  upcomingRestriction,
  restrictions: z.array(cited),
  funds: z.array(z.object({ applies, amount: z.number().positive(), currency: z.string().regex(/^[A-Z]{3}$/),
    period: z.enum(["month", "year", "once"]), note: str.nullable(), sourceUrl: url })),
  fees: z.array(z.object({ applies, label: str, amount: z.number().min(0), currency: z.string().regex(/^[A-Z]{3}$/), sourceUrl: url })),
  processing: z.array(z.object({ applies, text: str, sourceUrl: url })),
  insurance: z.object({ summary: str, sourceUrl: url }).nullable(),
  accommodation: z.object({ summary: str, sourceUrl: url }).nullable(),
  allowances: z.array(z.object({ scholarshipSlug: str.nullable(), summary: str, sourceUrl: url })),
  statistics: z.array(z.object({
    category: str,
    nationality: z.enum(["BD", "ALL"]),
    period: str,
    decidedCount: z.number().int().nonnegative().nullable(),
    approvedCount: z.number().int().nonnegative().nullable(),
    refusedCount: z.number().int().nonnegative().nullable(),
    withdrawnCount: z.number().int().nonnegative().nullable(),
    rate: z.number().min(0).max(1).nullable(),
    rateBasis: str.nullable(),
    sampleSize: z.number().int().nonnegative().nullable(),
    qualityFlags: z.array(z.enum(["small-count", "low-reliability", "provisional"])),
    sourceUrl: url,
    accessedOn: date,
  })),
  statisticsNote: str,
  recentChanges: z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/), text: str, sourceUrl: url })),
  unknowns: z.array(str),
});

export const familyCatalog = z.object({ verifiedOn: date, items: z.array(familyRecord) });
export type FamilyRecord = z.infer<typeof familyRecord>;
