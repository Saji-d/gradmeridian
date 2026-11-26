import { z } from "zod";
import evidence from "../../data/seeds/living-costs.json";
import { countryCode, date, slug, str, url } from "./catalog-schema.ts";

export const livingCategories = {
  accommodation: "Accommodation for two",
  food: "Food for two",
  transport: "Local transport for two",
  insurance: "Health insurance for two",
  "other-living": "Other living costs for two",
} as const;

type LivingCategory = keyof typeof livingCategories;
const sourceAmount = z.object({
  minimum: z.number().nonnegative(),
  maximum: z.number().positive().optional(),
  basis: z.enum(["single student", "single adult", "couple", "family"]),
  period: z.enum(["week", "month", "year"]),
  detail: str,
}).refine(({ minimum, maximum }) => maximum === undefined || maximum >= minimum);

const source = z.object({
  country: countryCode,
  university: slug.optional(),
  publisher: str,
  url,
  accessedOn: date,
  currency: z.string().regex(/^[A-Z]{3}$/),
  costs: z.partialRecord(z.enum(Object.keys(livingCategories) as LivingCategory[]), sourceAmount),
});

export const livingCostSources = z.array(source).parse(evidence);

export function livingCost(country: string, university: string, category: LivingCategory) {
  const matching = livingCostSources.filter((item) => item.country === country && item.costs[category]);
  const item = matching.find((item) => item.university && item.university === university)
    ?? matching.find((item) => !item.university);
  const cost = item?.costs[category];
  if (!item || !cost) return null;
  const base = cost.maximum === undefined ? cost.minimum : (cost.minimum + cost.maximum) / 2;
  const multiplier = cost.basis.startsWith("single") ? 2 : 1;
  const monthly = cost.period === "week" ? base * 52 / 12 : cost.period === "year" ? base / 12 : base;
  const amount = Math.round(monthly * multiplier * 100) / 100;
  const range = cost.maximum === undefined ? `${cost.minimum}` : `(${cost.minimum} + ${cost.maximum}) ÷ 2`;
  const formula = `${range}${multiplier === 2 ? " × 2" : ""}${cost.period === "week" ? " × 52 ÷ 12" : cost.period === "year" ? " ÷ 12" : ""}`;
  return {
    amount,
    currency: item.currency,
    sourceUrl: item.url,
    accessedOn: item.accessedOn,
    note: `Monthly planning estimate for two · ${item.publisher} · ${item.university ? "university" : "destination"} evidence. ${cost.detail} Source basis: ${cost.basis}, ${item.currency} per ${cost.period}. ${formula} = ${item.currency} ${amount}/month.`,
  };
}
