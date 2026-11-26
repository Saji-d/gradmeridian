import { z } from "zod";
import { date, slug, str, url } from "./catalog-schema.ts";

const currency = z.string().regex(/^[A-Z]{3}$/);
const source = url.nullable().default(null);
const checkedOn = date.nullable().default(null);
const feeVariant = z.object({
  amount: z.number().positive(),
  currency,
  scope: str,
  refundability: z.enum(["refundable", "non-refundable", "conditional", "unknown"]),
  waiver: z.enum(["available", "not-available", "not-applicable", "unknown"]),
  waiverDetails: str.nullable().default(null),
  sourceUrl: url,
  verifiedOn: date,
});
const fundingPeriod = z.enum(["month", "year", "semester", "one-time", "program-total", "unknown"]);
const moneyVariant = z.object({
  amount: z.number().positive(),
  maximumAmount: z.number().positive().nullable().default(null),
  currency,
  period: fundingPeriod,
  duration: str.nullable().default(null),
  scope: str,
  sourceUrl: url,
  verifiedOn: date,
}).superRefine((item, context) => {
  if (item.maximumAmount !== null && item.maximumAmount < item.amount) {
    context.addIssue({ code: "custom", message: "A funding range maximum cannot be less than its minimum" });
  }
  if (item.period === "unknown") {
    context.addIssue({ code: "custom", message: "A funding variant needs a period" });
  }
});
const fee = z.object({
  status: z.enum(["fee", "no-fee", "not-required", "unknown"]).default("unknown"),
  amount: z.number().positive().nullable().default(null),
  currency: currency.nullable().default(null),
  variants: z.array(feeVariant).default([]),
  refundability: z.enum(["refundable", "non-refundable", "conditional", "unknown"]).default("unknown"),
  waiver: z.enum(["available", "not-available", "not-applicable", "unknown"]).default("unknown"),
  waiverDetails: str.nullable().default(null),
  waiverSourceUrl: source,
  waiverVerifiedOn: checkedOn,
  detail: str.nullable().default(null),
  sourceUrl: source,
  verifiedOn: checkedOn,
}).superRefine((item, context) => {
  if (item.status === "fee" && ((item.amount === null) !== (item.currency === null)
    || item.amount === null && item.variants.length === 0)) {
    context.addIssue({ code: "custom", message: "A fee needs a positive amount and currency or sourced fee variants" });
  }
  if (item.status === "fee" && item.variants.length > 0 && item.amount !== null) {
    context.addIssue({ code: "custom", message: "A variable fee cannot also have one fixed amount" });
  }
  if (item.status !== "fee" && (item.amount !== null || item.currency !== null || item.variants.length > 0)) {
    context.addIssue({ code: "custom", message: "Only a confirmed fee can have an amount" });
  }
  if (item.status !== "unknown" && (!item.sourceUrl || !item.verifiedOn)) {
    context.addIssue({ code: "custom", message: "A confirmed fee needs a source and verification date" });
  }
});

const evidence = z.object({
  detail: str.nullable().default(null),
  sourceUrl: source,
  verifiedOn: checkedOn,
});
const tuition = z.object({
  status: z.enum(["full", "partial", "variable", "none", "unknown"]).default("unknown"),
  percentage: z.number().int().min(1).max(100).nullable().default(null),
  detail: str.nullable().default(null),
  sourceUrl: source,
  verifiedOn: checkedOn,
}).superRefine((item, context) => {
  if (item.status === "full" && item.percentage !== 100) {
    context.addIssue({ code: "custom", message: "Full tuition coverage must be explicitly 100%" });
  }
  if (item.status === "partial" && item.percentage === 100) {
    context.addIssue({ code: "custom", message: "Partial tuition coverage cannot be 100%" });
  }
  if (item.status === "variable" && item.percentage !== null) {
    context.addIssue({ code: "custom", message: "Variable tuition coverage cannot have one fixed percentage" });
  }
  if (item.status !== "unknown" && (!item.sourceUrl || !item.verifiedOn)) {
    context.addIssue({ code: "custom", message: "A tuition claim needs a source and verification date" });
  }
});
const benefit = z.object({
  status: z.enum(["provided", "not-included", "conditional", "unknown"]).default("unknown"),
  amount: z.number().positive().nullable().default(null),
  currency: currency.nullable().default(null),
  period: z.enum(["month", "year", "semester", "one-time", "program-total", "unknown"]).default("unknown"),
  duration: str.nullable().default(null),
  detail: str.nullable().default(null),
  sourceUrl: source,
  verifiedOn: checkedOn,
}).superRefine((item, context) => {
  if ((item.amount === null) !== (item.currency === null)) {
    context.addIssue({ code: "custom", message: "A monetary benefit needs both amount and currency" });
  }
  if ((item.amount !== null || item.status !== "unknown") && (!item.sourceUrl || !item.verifiedOn)) {
    context.addIssue({ code: "custom", message: "A funding claim needs a source and verification date" });
  }
});
export const scholarshipFundingRecord = z.object({
  sourceUrl: url,
  checkedOn: date.nullable().default(null),
  universityApplicationFee: fee.prefault({}),
  scholarshipApplicationFee: fee.prefault({}),
  tuitionCoverage: tuition.prefault({}),
  stipend: evidence.extend({
    status: z.enum(["provided", "not-included", "conditional", "unknown"]).default("unknown"),
    amount: z.number().positive().nullable().default(null),
    currency: currency.nullable().default(null),
    period: fundingPeriod.default("unknown"),
    duration: str.nullable().default(null),
    variants: z.array(moneyVariant).default([]),
  }).superRefine((item, context) => {
    if ((item.amount === null) !== (item.currency === null)) {
      context.addIssue({ code: "custom", message: "A stipend needs both amount and currency" });
    }
    if (item.amount !== null && (item.period === "unknown" || item.status === "unknown" || item.status === "not-included"
      || !item.sourceUrl || !item.verifiedOn)) {
      context.addIssue({ code: "custom", message: "A stipend figure needs a period, source and verification date" });
    }
    if (item.variants.length > 0 && (item.status === "unknown" || item.status === "not-included")) {
      context.addIssue({ code: "custom", message: "Sourced stipend variants require provided or conditional support" });
    }
    if (item.amount !== null && item.variants.length > 0) {
      context.addIssue({ code: "custom", message: "A stipend with variants cannot also have one fixed amount" });
    }
    if (item.status === "not-included" && (item.amount !== null || item.variants.length > 0)) {
      context.addIssue({ code: "custom", message: "A non-included stipend cannot have an amount" });
    }
    if (item.status !== "unknown" && (!item.sourceUrl || !item.verifiedOn)) {
      context.addIssue({ code: "custom", message: "A stipend claim needs a source and verification date" });
    }
  }).prefault({}),
  travel: benefit.prefault({}),
  insurance: benefit.prefault({}),
  familyAllowance: benefit.prefault({}),
  linkedUniversities: z.record(slug, fee).default({}),
});

export const scholarshipFundingCatalog = z.object({
  verifiedOn: date,
  items: z.record(slug, scholarshipFundingRecord),
});

export type FeeEvidence = z.infer<typeof fee>;
export type FundingRecord = z.infer<typeof scholarshipFundingRecord>;
export type FundingBenefit = z.infer<typeof benefit>;
