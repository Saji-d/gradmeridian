import data from "../../data/seeds/scholarship-funding.json";
import scholarshipData from "../../data/seeds/scholarships.json";
import { scholarshipFundingCatalog, scholarshipFundingRecord, type FeeEvidence, type FundingRecord } from "./scholarship-funding-schema";

const catalog = scholarshipFundingCatalog.parse(data);
const knownSlugs = new Set(scholarshipData.items.map(({ slug }) => slug));
const extraSlugs = Object.keys(catalog.items).filter((slug) => !knownSlugs.has(slug));
if (extraSlugs.length) {
  throw new Error(`Funding details reference unknown scholarship slugs: ${extraSlugs.join(", ")}`);
}

const records = new Map(Object.entries(catalog.items));

export function fundingFor(slug: string, fallbackSourceUrl?: string): FundingRecord {
  const record = records.get(slug);
  if (!record) {
    if (!fallbackSourceUrl) throw new Error(`Missing official source for unresearched scholarship ${slug}`);
    return scholarshipFundingRecord.parse({ sourceUrl: fallbackSourceUrl });
  }
  const withFallbackEvidence = <T extends { sourceUrl: string | null; verifiedOn: string | null }>(item: T) => ({
    ...item,
    sourceUrl: item.sourceUrl ?? record.sourceUrl,
  });
  return {
    ...record,
    universityApplicationFee: withFallbackEvidence(record.universityApplicationFee),
    scholarshipApplicationFee: withFallbackEvidence(record.scholarshipApplicationFee),
    tuitionCoverage: withFallbackEvidence(record.tuitionCoverage),
    stipend: withFallbackEvidence(record.stipend),
    travel: withFallbackEvidence(record.travel),
    insurance: withFallbackEvidence(record.insurance),
    familyAllowance: withFallbackEvidence(record.familyAllowance),
    linkedUniversities: Object.fromEntries(Object.entries(record.linkedUniversities)
      .map(([universitySlug, fee]) => [universitySlug, withFallbackEvidence(fee)])),
  };
}

export function fundingForDisplay(
  slug: string,
  sourceUrl: string,
  tuitionCoveragePct: number | null,
  verifiedOn: string,
): FundingRecord {
  const record = fundingFor(slug, sourceUrl);
  if (record.tuitionCoverage.status !== "unknown" || tuitionCoveragePct === null) return record;
  return {
    ...record,
    tuitionCoverage: {
      ...record.tuitionCoverage,
      status: tuitionCoveragePct === 100 ? "full" : "partial",
      percentage: tuitionCoveragePct,
      sourceUrl,
      verifiedOn,
    },
  };
}

export function universityApplicationFee(record: FundingRecord): FeeEvidence {
  if (record.universityApplicationFee.status !== "unknown") return record.universityApplicationFee;
  const linked = Object.values(record.linkedUniversities);
  return linked.length === 1 ? linked[0] : record.universityApplicationFee;
}

export function hasNoApplicationFee(record: FundingRecord) {
  const universityFee = universityApplicationFee(record);
  const noFee = (fee: FeeEvidence) => fee.status === "no-fee" || fee.status === "not-required";
  return noFee(universityFee) && noFee(record.scholarshipApplicationFee);
}

export function confirmedTuitionStatus(record: FundingRecord) {
  return record.tuitionCoverage.status === "unknown" ? null : record.tuitionCoverage.status;
}

export function feeText(fee: FeeEvidence) {
  if (fee.status === "no-fee") return "No fee (confirmed)";
  if (fee.status === "not-required") return "No separate application";
  if (fee.status === "fee" && fee.variants.length) {
    const currencies = [...new Set(fee.variants.map(({ currency }) => currency))];
    return currencies.length === 1 ? `${currencies[0]} (varies by course)` : "Fees vary by course";
  }
  if (fee.status === "fee" && fee.amount !== null && fee.currency) {
    return `${fee.currency} ${new Intl.NumberFormat("en").format(fee.amount)}`;
  }
  return "Not verified";
}

export function tuitionText(record: FundingRecord) {
  const { status, percentage } = record.tuitionCoverage;
  if (status === "unknown") return "Not verified";
  if (status === "full") return "Full tuition";
  if (status === "variable") return "Varies by award";
  if (status === "none") return "No tuition coverage";
  return percentage === null ? "Partial tuition" : `${percentage}% tuition`;
}

export function stipendText(record: FundingRecord) {
  const { status, amount, currency, period, variants } = record.stipend;
  if (status === "not-included") return "No living-cost stipend";
  if (variants.length) {
    const currencies = [...new Set(variants.map(({ currency: variantCurrency }) => variantCurrency))];
    if (currencies.length !== 1) return "Funding varies by award type";
    const minimum = Math.min(...variants.map(({ amount: value }) => value));
    const maximum = Math.max(...variants.map(({ amount: value, maximumAmount }) => maximumAmount ?? value));
    const periods = [...new Set(variants.map(({ period: variantPeriod }) => variantPeriod))];
    const suffix = periods.length === 1 ? {
      month: "per month",
      year: "per year",
      semester: "per semester",
      "one-time": "one time",
      "program-total": "total",
      unknown: "",
    }[periods[0]] : "";
    const values = minimum === maximum
      ? new Intl.NumberFormat("en").format(minimum)
      : `${new Intl.NumberFormat("en").format(minimum)}-${new Intl.NumberFormat("en").format(maximum)}`;
    return `${currencies[0]} ${values}${suffix ? ` ${suffix}` : ""} (varies by award type)`;
  }
  if (amount === null || currency === null) {
    if (status === "provided") return "Stipend provided; amount not verified";
    if (status === "conditional") return "Conditional stipend; amount not verified";
    return "Not verified";
  }
  const suffix = {
    month: "per month",
    year: "per year",
    semester: "per semester",
    "one-time": "one time",
    "program-total": "total",
    unknown: "",
  }[period];
  return `${currency} ${new Intl.NumberFormat("en").format(amount)}${suffix ? ` ${suffix}` : ""}`;
}

