import { z } from "zod";
import { date, slug, str, url } from "./catalog-schema";
import seed from "../../data/seeds/intake-preparation.json";

const cycle = z.strictObject({
  id: slug,
  intake: str,
  opens: date.nullable(),
  closes: date.nullable(),
  source: url,
  reviewedOn: date,
  notes: str.optional(),
  references: z.array(z.strictObject({ label: str, detail: str, source: url })).optional(),
  intakeYear: z.number().int().min(2026).optional(),
  announcement: z.literal(true).optional(),
}).refine(({ opens, closes }) => !opens || !closes || opens <= closes, "Opening follows closing")
  .refine(({ announcement, opens, closes, intakeYear }) => !announcement || Boolean(intakeYear && (opens || closes)), "Announcements require an explicit intake year and an official application date");

export const preparationSchema = z.array(z.strictObject({
  slug,
  estimate: z.strictObject({ window: str, basis: str, source: url }).optional(),
  guidance: str.optional(),
  cycles: z.array(cycle),
})).superRefine((entries, context) => {
  const slugs = new Set<string>();
  for (const [index, entry] of entries.entries()) {
    if (slugs.has(entry.slug)) context.addIssue({ code: "custom", path: [index, "slug"], message: "Duplicate scholarship" });
    slugs.add(entry.slug);
    if (new Set(entry.cycles.map(({ id }) => id)).size !== entry.cycles.length) {
      context.addIssue({ code: "custom", path: [index, "cycles"], message: "Duplicate cycle" });
    }
  }
});

export const preparationEntries = preparationSchema.parse(seed);
export const preparationBySlug = new Map(preparationEntries.map((entry) => [entry.slug, entry]));
export type Preparation = z.infer<typeof preparationSchema>[number];

export function intakeAnnouncements(entries: Preparation[]) {
  return entries.flatMap((entry) => entry.cycles.filter((cycle) => cycle.announcement).map((cycle) => ({
    id: `${entry.slug}:${cycle.id}`, slug: entry.slug, intake: cycle.intake, source: cycle.source, reviewedOn: cycle.reviewedOn,
  })));
}

export type IntakeAnnouncement = ReturnType<typeof intakeAnnouncements>[number];

export function preparationWindow({ cycles, estimate }: Preparation) {
  const confirmed = cycles.filter(({ intakeYear, announcement }) => intakeYear === 2028 && announcement);
  if (confirmed.length) return { status: "confirmed", cycles: confirmed } as const;
  if (estimate) return { status: "tentative", estimate } as const;
  return { status: "unknown" } as const;
}
