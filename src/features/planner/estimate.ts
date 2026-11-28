import { scholarships } from "@/lib/catalog";
import { familyFor } from "@/lib/family";
import { calculateBudget, type BudgetLine, type BudgetPeriod } from "@/lib/budget-planner";
import { fundingForDisplay, universityApplicationFee } from "@/lib/scholarship-funding";
import type { FeeEvidence, FundingBenefit, FundingRecord } from "@/lib/scholarship-funding-schema";
import { livingCategories, livingCost } from "@/lib/living-costs";
import type { ScenarioDraft } from "./record";

export const periodLabels: Record<BudgetPeriod, string> = {
  "one-time": "One time",
  monthly: "Monthly",
  yearly: "Yearly",
  "program-total": "Whole programme",
  unknown: "Not set",
};
export const countryCurrencies: Record<string, string> = {
  AE: "AED", AU: "AUD", CA: "CAD", CH: "CHF", DE: "EUR", FI: "EUR", FR: "EUR", GB: "GBP",
  HU: "HUF", IE: "EUR", IT: "EUR", JP: "JPY", KR: "KRW", NL: "EUR", SA: "SAR", SE: "SEK", TR: "TRY", US: "USD",
};

export type LineConfig = BudgetLine & { note?: string; category: "cost" | "funding" };

export function displayNumber(value: number) {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(value);
}

function line(
  id: string, label: string, amount: number | null, currency: string | null, period: BudgetPeriod,
  sourceUrl: string | null, checkedOn: string | null, category: LineConfig["category"], note?: string,
  coveragePercent?: number | null, confirmed?: boolean,
): LineConfig {
  return { id, label, amount, currency, period, sourceUrl, checkedOn, category, note, coveragePercent, confirmed };
}

function feeDefault(fee: FeeEvidence) {
  if (fee.status === "no-fee" || fee.status === "not-required") {
    return { amount: 0, currency: "BDT", sourceUrl: fee.sourceUrl, verifiedOn: fee.verifiedOn, note: fee.detail ?? "No separate fee confirmed." };
  }
  if (fee.status === "fee" && fee.amount !== null && fee.currency) {
    return { amount: fee.amount, currency: fee.currency, sourceUrl: fee.sourceUrl, verifiedOn: fee.verifiedOn, note: fee.detail ?? undefined };
  }
  if (fee.status === "fee" && fee.variants.length === 1) {
    const variant = fee.variants[0];
    return { amount: variant.amount, currency: variant.currency, sourceUrl: variant.sourceUrl, verifiedOn: variant.verifiedOn, note: variant.scope };
  }
  const options = fee.variants.map((variant) => `${variant.currency} ${displayNumber(variant.amount)} (${variant.scope})`).join("; ");
  return {
    amount: null, currency: fee.variants[0]?.currency ?? null,
    sourceUrl: fee.sourceUrl, verifiedOn: fee.verifiedOn,
    note: options ? `Course-specific amounts; enter the one that applies: ${options}` : fee.detail ?? "Fee amount or status is not verified.",
  };
}

function benefitDefault(benefit: FundingBenefit, id: string) {
  const explicitNoFunding = benefit.status === "not-included";
  const confirmed = benefit.status === "provided" && benefit.amount !== null && benefit.currency !== null;
  return line(
    id,
    id === "stipend" ? "Scholarship stipend" : "Family allowance",
    explicitNoFunding ? 0 : confirmed ? benefit.amount : null,
    explicitNoFunding ? "BDT" : benefit.currency,
    explicitNoFunding ? "program-total" : benefit.period === "month" ? "monthly"
      : benefit.period === "year" ? "yearly"
        : benefit.period === "one-time" ? "one-time"
          : benefit.period === "program-total" ? "program-total" : "unknown",
    benefit.sourceUrl,
    benefit.verifiedOn,
    "funding",
    explicitNoFunding ? "The catalogue confirms this benefit is not included."
      : confirmed ? benefit.detail ?? undefined : benefit.detail ?? "No exact, confirmed amount is available.",
    undefined,
    explicitNoFunding || confirmed,
  );
}

function stipendDefault(record: FundingRecord) {
  const stipend = record.stipend;
  const exactAmount = stipend.amount !== null && stipend.currency !== null
    ? { amount: stipend.amount, currency: stipend.currency, period: stipend.period, sourceUrl: stipend.sourceUrl, verifiedOn: stipend.verifiedOn }
    : stipend.variants.length === 1 && stipend.variants[0].maximumAmount === null
      ? { ...stipend.variants[0], period: stipend.variants[0].period }
      : null;
  const notIncluded = stipend.status === "not-included";
  const period = exactAmount?.period === "month" ? "monthly"
    : exactAmount?.period === "year" ? "yearly"
      : exactAmount?.period === "one-time" ? "one-time"
        : exactAmount?.period === "program-total" ? "program-total" : "unknown";
  const variants = stipend.variants.map((item) =>
    `${item.currency} ${displayNumber(item.amount)}${item.maximumAmount ? `–${displayNumber(item.maximumAmount)}` : ""} ${periodLabels[item.period === "month" ? "monthly" : item.period === "year" ? "yearly" : "unknown"].toLowerCase()} (${item.scope})`)
    .join("; ");
  return line(
    "stipend", "Scholarship stipend",
    notIncluded ? 0 : exactAmount ? exactAmount.amount : null,
    notIncluded ? "BDT" : exactAmount?.currency ?? stipend.variants[0]?.currency ?? null,
    notIncluded ? "program-total" : exactAmount ? period : "unknown",
    exactAmount?.sourceUrl ?? stipend.sourceUrl,
    exactAmount?.verifiedOn ?? stipend.verifiedOn,
    "funding",
    notIncluded ? "The catalogue confirms no living-cost stipend."
      : variants ? `Choose the confirmed amount for your award type: ${variants}`
        : stipend.detail ?? "The stipend amount or period is not verified.",
    undefined,
    notIncluded || (stipend.status === "provided" && exactAmount !== null),
  );
}

export function makeLines(awardSlug: string, universitySlug: string, legacyLiving: boolean): LineConfig[] {
  const award = scholarships.items.find((item) => item.slug === awardSlug);
  if (!award) return [];
  const record = fundingForDisplay(award.slug, award.officialUrl, award.tuitionCoveragePct, award.verifiedOn);
  const countryCurrency = countryCurrencies[award.countryCode] ?? "";
  const feeLine = (id: string, label: string, fee: FeeEvidence) => {
    const value = feeDefault(fee);
    return line(id, label, value.amount, value.currency, "one-time",
      fee.status === "unknown" ? null : value.sourceUrl,
      value.verifiedOn, "cost", value.note);
  };
  const applicationFee = universityApplicationFee(record);
  const lines: LineConfig[] = [
    feeLine("university-fee", "University application fee", applicationFee),
    feeLine("award-fee", "Scholarship application fee", record.scholarshipApplicationFee),
  ];

  const family = familyFor(award.countryCode);
  const visaFees = (["student", "spouse"] as const).flatMap((person) => {
    const shared = family?.fees.filter((fee) => fee.applies === "both") ?? [];
    const applicable = family?.fees.filter((fee) => fee.applies === person
      || (person === "student" && fee.applies === "both")) ?? [];
    if (person === "spouse" && applicable.length === 0 && shared.some((fee) => !/later extension|renewal/i.test(fee.label))) {
      return [];
    }
    const initial = applicable.filter((fee) => !/subsequent|later extension|renewal/i.test(fee.label));
    if (person === "spouse" && initial.some((fee) => fee.applies === "both")) return [];
    const conditional = applicable.filter((fee) => /subsequent|only where it applies|if applicable/i.test(fee.label));
    const initialLines = initial.length === 0
      ? [line(`visa-${person}-unknown`, `${person === "student" ? "Student" : "Spouse"} visa fee`, null, null,
        "one-time", null, family?.reviewedOn ?? null, "cost", "No applicable initial visa fee is confirmed in the country evidence.")]
      : initial.map((fee, index) => line(
        `visa-${person}-${index}`,
        `${fee.applies === "both" ? "Student and spouse" : person === "student" ? "Student" : "Spouse"} visa fee — ${fee.label}`,
        fee.amount,
        fee.currency,
        /per year/i.test(fee.label) ? "yearly" : "one-time",
        fee.sourceUrl,
        family?.reviewedOn ?? null,
        "cost",
      ));
    const conditionalLines = conditional.map((fee, index) => line(
      `visa-${person}-conditional-${index}`,
      `${person === "student" ? "Student" : "Spouse"} conditional visa charge — ${fee.label}`,
      null,
      fee.currency,
      "one-time",
      fee.sourceUrl,
      family?.reviewedOn ?? null,
      "cost",
      "Applicability is not confirmed. Enter the charge or enter zero only after confirming it does not apply.",
    ));
    return [...initialLines, ...conditionalLines];
  });
  const tuition = record.tuitionCoverage;
  const coveragePercent = tuition.status === "full" ? 100 : tuition.status === "none" ? 0
    : tuition.status === "partial" ? tuition.percentage : null;
  const tuitionFullyCovered = coveragePercent === 100;
  const tuitionNote = tuitionFullyCovered
    ? "Full tuition coverage is confirmed. Remaining tuition is zero; no tuition amount is needed."
    : coveragePercent === null
    ? tuition.detail ?? "Tuition coverage is not quantified in the reviewed evidence."
    : `${coveragePercent}% tuition coverage from a cited source is applied to the full-programme tuition you enter.`;
  const sourceTuition = line("tuition",
    tuitionFullyCovered ? "Remaining tuition after full scholarship coverage" : "Tuition before scholarship (whole programme)",
    tuitionFullyCovered ? 0 : null, tuitionFullyCovered ? "BDT" : countryCurrency || null,
    "program-total", tuition.sourceUrl, tuition.verifiedOn, "cost", tuitionNote, coveragePercent);
  const livingLines = [
    line("travel", "Travel for both people", null, countryCurrency || null, "one-time", null, null, "cost",
      "No comparable official travel estimate was loaded. Enter your own expected total for two."),
  ];
  for (const id of Object.keys(livingCategories) as (keyof typeof livingCategories)[]) {
    if (legacyLiving && (id === "food" || id === "transport" || id === "other-living")) continue;
    const estimate = livingCost(award.countryCode, universitySlug, id);
    livingLines.push(line(id, livingCategories[id], estimate?.amount ?? null,
      estimate?.currency ?? (countryCurrency || null), estimate || id !== "insurance" ? "monthly" : "unknown",
      estimate?.sourceUrl ?? null, estimate?.accessedOn ?? null, "cost",
      estimate?.note ?? "No estimate available. Enter the amount you expect to pay for both people."));
  }
  if (legacyLiving) livingLines.push(line("living", "Living costs for two", null, countryCurrency || null, "monthly",
    null, null, "cost", "This saved combined entry covers food, local transport and other living costs."));
  lines.push(...visaFees, sourceTuition, ...livingLines);
  lines.push(stipendDefault(record));
  lines.push(benefitDefault(record.familyAllowance, "family-allowance"));
  return lines;
}

export function updatedLine(config: LineConfig, draft: ScenarioDraft): LineConfig {
  const input = draft.values[config.id];
  const amountText = input?.amount ?? (config.amount === null ? "" : String(config.amount));
  const parsedAmount = amountText.trim() === "" ? null : Number(amountText);
  const period = input?.period ?? config.period;
  const currency = input?.currency ?? config.currency;
  return {
    ...config,
    amount: parsedAmount !== null && Number.isFinite(parsedAmount) ? parsedAmount : null,
    currency: currency?.trim().toUpperCase() || null,
    period,
    confirmed: config.id === "family-allowance" || config.id === "stipend"
      ? input?.confirmed ?? config.confirmed : config.confirmed,
  };
}

export function estimateScenario(draft: ScenarioDraft, rates: Record<string, number>) {
  const months = Number(draft.months);
  const lines = makeLines(draft.awardSlug, draft.universitySlug ?? "", Boolean(draft.values.living))
    .map((config) => updatedLine(config, draft));
  if (!lines.length) return null;
  return calculateBudget(
    lines.filter((line) => line.category === "cost"),
    lines.filter((line) => line.category === "funding"),
    Number.isInteger(months) && months > 0 ? months : null,
    rates,
  );
}
