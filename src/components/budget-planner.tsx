"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Heading } from "@/components/editorial";
import { destination, scholarships, universities } from "@/lib/catalog";
import { familyFor, money } from "@/lib/family";
import { calculateBudget, lineBdt, type BudgetLine, type BudgetPeriod } from "@/lib/budget-planner";
import { convertToBdt, dailySourceUrl, type CurrencyRatePayload } from "@/lib/currency-rates";
import {
  fundingForDisplay, universityApplicationFee,
} from "@/lib/scholarship-funding";
import type { FeeEvidence, FundingBenefit, FundingRecord } from "@/lib/scholarship-funding-schema";
import { livingCategories, livingCost } from "@/lib/living-costs";
import { formatDate } from "@/lib/format-date";

const STORAGE_KEY = "gradmeridian.budget-planner.v1";
const STORAGE_UNAVAILABLE = "__planner-storage-unavailable__";
let memorySnapshot = "";
const plannerListeners = new Set<() => void>();
const periodLabels: Record<BudgetPeriod, string> = {
  "one-time": "One time",
  monthly: "Monthly",
  yearly: "Yearly",
  "program-total": "Whole programme",
  unknown: "Not set",
};
const periodOptions: BudgetPeriod[] = ["one-time", "monthly", "yearly", "program-total", "unknown"];
const countryCurrencies: Record<string, string> = {
  AE: "AED", AU: "AUD", CA: "CAD", CH: "CHF", DE: "EUR", FI: "EUR", FR: "EUR", GB: "GBP",
  HU: "HUF", IE: "EUR", IT: "EUR", JP: "JPY", KR: "KRW", NL: "EUR", SA: "SAR", SE: "SEK", TR: "TRY", US: "USD",
};
const defaultRateState: CurrencyRatePayload = {
  rateDate: null,
  sourceName: "Frankfurter",
  sourceUrl: dailySourceUrl,
  mode: "unavailable",
  rates: {},
  assumptions: [],
};

type DraftValue = {
  amount: string;
  currency: string;
  period: BudgetPeriod;
  confirmed: boolean;
  referenceUrl?: string;
  referenceDate?: string;
};
type ScenarioDraft = { awardSlug: string; universitySlug?: string; months: string; values: Record<string, DraftValue> };
type LineConfig = BudgetLine & { note?: string; category: "cost" | "funding" };

function blankScenario(): ScenarioDraft {
  return { awardSlug: "", months: "", values: {} };
}

function isDraftValue(entry: unknown): entry is DraftValue {
  if (!entry || typeof entry !== "object") return false;
  const value = entry as Record<string, unknown>;
  return typeof value.amount === "string" && typeof value.currency === "string"
    && typeof value.period === "string" && periodOptions.includes(value.period as BudgetPeriod)
    && typeof value.confirmed === "boolean"
    && (value.referenceUrl === undefined || typeof value.referenceUrl === "string")
    && (value.referenceDate === undefined || typeof value.referenceDate === "string");
}

function validDraft(value: unknown): value is ScenarioDraft[] {
  if (!Array.isArray(value) || value.length !== 2) return false;
  return value.every((scenario) => scenario && typeof scenario === "object"
    && (scenario.universitySlug === undefined || typeof scenario.universitySlug === "string")
    && typeof scenario.awardSlug === "string" && typeof scenario.months === "string"
    && scenario.values && typeof scenario.values === "object"
    && Object.values(scenario.values).every(isDraftValue));
}

function subscribePlanner(listener: () => void) {
  plannerListeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    memorySnapshot = event.newValue ?? "";
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    plannerListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function plannerSnapshot() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? memorySnapshot;
  } catch {
    return memorySnapshot || STORAGE_UNAVAILABLE;
  }
}

function serverPlannerSnapshot() {
  return "";
}

function notifyPlanner() {
  plannerListeners.forEach((listener) => listener());
}

function writePlannerSnapshot(serialized: string) {
  memorySnapshot = serialized;
  try {
    localStorage.setItem(STORAGE_KEY, serialized);
    notifyPlanner();
    return true;
  } catch {
    notifyPlanner();
    return false;
  }
}

function clearPlannerSnapshot() {
  localStorage.removeItem(STORAGE_KEY);
  memorySnapshot = "";
  notifyPlanner();
}

function displayNumber(value: number) {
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

function makeLines(awardSlug: string, universitySlug: string, legacyLiving: boolean): LineConfig[] {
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

function updatedLine(config: LineConfig, draft: ScenarioDraft): BudgetLine {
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

function proofAmounts(code: string) {
  return familyFor(code)?.funds ?? [];
}

function RateEstimate({ line: budgetLine, months, rates }: {
  line: BudgetLine; months: number | null; rates: CurrencyRatePayload;
}) {
  const value = lineBdt(budgetLine, months, rates.rates);
  if (value === null || !budgetLine.currency) return <span className="planner-bdt">BDT estimate unavailable</span>;
  return <span className="planner-bdt">≈ BDT {displayNumber(value)}</span>;
}

function Scenario({
  index, draft, rateData, setDraft,
}: {
  index: number;
  draft: ScenarioDraft;
  rateData: CurrencyRatePayload;
  setDraft: (next: ScenarioDraft) => void;
}) {
  const award = scholarships.items.find(({ slug }) => slug === draft.awardSlug);
  const universitySlug = draft.universitySlug ?? "";
  const legacyLiving = Boolean(draft.values.living);
  const configs = useMemo(() => makeLines(draft.awardSlug, universitySlug, legacyLiving),
    [draft.awardSlug, universitySlug, legacyLiving]);
  const months = draft.months.trim() === "" ? null : Number(draft.months);
  const validMonths = months !== null && Number.isInteger(months) && months > 0 ? months : null;
  const lines = configs.map((config) => updatedLine(config, draft));
  const costs = lines.filter((item) => item.id !== "stipend" && item.id !== "family-allowance");
  const support = lines.filter((item) => item.id === "stipend" || item.id === "family-allowance");
  const estimate = award
    ? calculateBudget(costs, support, validMonths, rateData.rates)
    : { complete: false, gapBdt: null, expensesBdt: null, fundingBdt: null, missing: ["Choose a scholarship award."] };
  const proofs = proofAmounts(award?.countryCode ?? "");

  const replace = (id: string, key: keyof DraftValue, value: string | boolean) => {
    const config = configs.find((item) => item.id === id);
    const current = draft.values[id] ?? {
      amount: config?.amount === null || config?.amount === undefined ? "" : String(config.amount),
      currency: config?.currency ?? "",
      period: config?.period ?? "unknown",
      confirmed: config?.confirmed ?? false,
      referenceUrl: "",
      referenceDate: "",
    };
    setDraft({ ...draft, values: { ...draft.values, [id]: { ...current, [key]: value } } });
  };

  const changeAward = (slug: string) => setDraft({ ...blankScenario(), awardSlug: slug });
  const grouped: [string, LineConfig[]][] = [
    ["Application and visa fees", configs.filter(({ id }) => id.includes("fee") || id.startsWith("visa-"))],
    ["Tuition, travel and living", configs.filter(({ id }) => ["tuition", "travel", "living"].includes(id) || id in livingCategories)],
    ["Award funding", configs.filter(({ id }) => ["stipend", "family-allowance"].includes(id))],
  ];

  return <section className="planner-scenario workspace-panel" aria-labelledby={`scenario-${index}-title`}>
    <h2 id={`scenario-${index}-title`}>Plan {index}</h2>
    <label className="planner-award">Scholarship and destination
      <select aria-label={`Plan ${index} scholarship`} value={draft.awardSlug} onChange={(event) => changeAward(event.target.value)}>
        <option value="">Choose an award</option>
        {scholarships.items.map((item) => <option value={item.slug} key={item.slug}>{item.name} — {destination(item.countryCode)}</option>)}
      </select>
      <small>Changing the award clears this plan’s inputs.</small>
    </label>
    {award && <>
      <p className="planner-country">{destination(award.countryCode)} · {award.name}</p>
      <label className="planner-award">University (optional)
        <select aria-label={`Plan ${index} university`} value={universitySlug}
          onChange={(event) => setDraft({ ...draft, universitySlug: event.target.value })}>
          <option value="">Use destination estimates</option>
          {universities.items.filter((item) => item.countryCode === award.countryCode).map((item) =>
            <option key={item.slug} value={item.slug}>{item.name}</option>)}
        </select>
        <small>University estimates take priority where available. Your edits are kept.</small>
      </label>
      <label className="planner-duration">Study duration in months
        <input aria-label={`Plan ${index} study duration in months`} type="number" min="1" step="1"
          value={draft.months} onChange={(event) => setDraft({ ...draft, months: event.target.value })} />
        <small>Required to total monthly and yearly amounts. No duration is assumed.</small>
      </label>
      {grouped.map(([heading, items]) => <section className="planner-input-group" key={heading}>
        <h3>{heading}</h3>
        {items.map((config) => {
          const effective = updatedLine(config, draft);
          const stored = draft.values[config.id];
          const amount = stored?.amount ?? (config.amount === null ? "" : String(config.amount));
          const currency = stored?.currency ?? config.currency ?? "";
          const period = stored?.period ?? config.period;
          const benefit = config.id === "stipend" || config.id === "family-allowance";
          const hasCustomReference = ["tuition", "travel", "living"].includes(config.id) || config.id in livingCategories
            || config.id.endsWith("-unknown");
          const fixedFullCoverage = config.id === "tuition" && config.coveragePercent === 100;
          return <fieldset className="planner-line" key={config.id}>
            <legend>{config.label}</legend>
            <div className="planner-controls">
              <label>Amount
                <input aria-label={`Plan ${index} ${config.label} amount`} type="number" min="0" step="any"
                  disabled={fixedFullCoverage}
                  value={amount} onChange={(event) => replace(config.id, "amount", event.target.value)} />
              </label>
              <label>Currency
                <input aria-label={`Plan ${index} ${config.label} currency`} type="text" maxLength={3}
                  disabled={fixedFullCoverage}
                  autoCapitalize="characters" placeholder="ISO code" value={currency}
                  onChange={(event) => replace(config.id, "currency", event.target.value.toUpperCase())} />
              </label>
              <label>Period
                <select aria-label={`Plan ${index} ${config.label} period`} value={period}
                  disabled={fixedFullCoverage}
                  onChange={(event) => replace(config.id, "period", event.target.value)}>
                  {periodOptions.map((option) => <option key={option} value={option}>{periodLabels[option]}</option>)}
                </select>
              </label>
            </div>
            {benefit && <label className="planner-confirm">
              <input type="checkbox" checked={stored?.confirmed ?? Boolean(config.confirmed)}
                onChange={(event) => replace(config.id, "confirmed", event.target.checked)} />
              {config.id === "family-allowance"
                ? "I confirmed this allowance applies to us"
                : "I confirmed this stipend and amount in my award terms"}
            </label>}
            <p className="planner-line-note">{stored && config.sourceUrl && config.id in livingCategories && "Your entry · Evidence baseline: "}{config.note ?? "Enter the amount that applies to your application."}</p>
            {config.sourceUrl && <p className="planner-source">
              <a href={config.sourceUrl}>Evidence source</a>
              {config.checkedOn && <> · checked {formatDate(config.checkedOn)}</>}
            </p>}
            {hasCustomReference && <div className="planner-reference">
              <label>Your reference URL (optional)
                <input type="url" aria-label={`Plan ${index} ${config.label} reference URL`}
                  value={stored?.referenceUrl ?? ""} onChange={(event) => replace(config.id, "referenceUrl", event.target.value)} />
              </label>
              <label>Reference checked (optional)
                <input type="date" aria-label={`Plan ${index} ${config.label} reference date`}
                  value={stored?.referenceDate ?? ""} onChange={(event) => replace(config.id, "referenceDate", event.target.value)} />
              </label>
              <small>Your entry is not independently verified. These details stay in this browser.</small>
            </div>}
            <RateEstimate line={effective} months={validMonths} rates={rateData} />
          </fieldset>;
        })}
      </section>)}
      <section className="planner-proof" aria-labelledby={`proof-${index}`}>
        <h3 id={`proof-${index}`}>Proof of funds — separate from expenses</h3>
        <p>These are amounts officials ask applicants to show, not money spent. They are never added to the funding gap.</p>
        {proofs.length ? <ul>{proofs.map((item, proofIndex) => {
          const bdt = convertToBdt(item.amount, item.currency, rateData.rates);
          return <li key={`${item.applies}-${item.amount}-${proofIndex}`}>
            {item.applies}: {money(item.amount, item.currency)} {item.period}
            {bdt === null ? "" : ` (≈ BDT ${displayNumber(bdt)})`}
            {item.note && ` — ${item.note}`}{" "}
            <a href={item.sourceUrl}>Official source</a> · checked {formatDate(familyFor(award.countryCode)!.reviewedOn)}
          </li>;
        })}</ul> : <p>Not confirmed for this destination.</p>}
      </section>
    </>}
    <section className={`planner-result${estimate.complete ? " is-complete" : ""}`} aria-live="polite">
      <h3>Estimated funding gap</h3>
      {estimate.complete
        ? <p className="planner-total">BDT {displayNumber(estimate.gapBdt!)}</p>
        : <><p className="planner-total">Incomplete estimate</p>
          <p>Missing or unconfirmed:</p>
          <ul>{estimate.missing.map((item) => <li key={item}>{item}</li>)}</ul></>}
      {estimate.complete && <>
        <p>Costs: BDT {displayNumber(estimate.expensesBdt!)} · confirmed stipend and family allowance: BDT {displayNumber(estimate.fundingBdt!)}</p>
        <p>A negative gap is an estimated surplus, not a guarantee of affordability.</p>
      </>}
    </section>
  </section>;
}

export function BudgetPlanner() {
  const storedDraft = useSyncExternalStore(subscribePlanner, plannerSnapshot, serverPlannerSnapshot);
  const scenarios = useMemo(() => {
    if (!storedDraft || storedDraft === STORAGE_UNAVAILABLE) return [blankScenario(), blankScenario()];
    try {
      const parsed: unknown = JSON.parse(storedDraft);
      return validDraft(parsed) ? parsed : [blankScenario(), blankScenario()];
    } catch {
      return [blankScenario(), blankScenario()];
    }
  }, [storedDraft]);
  const [rateData, setRateData] = useState(defaultRateState);
  const [storageMessage, setStorageMessage] = useState("");
  const [rateMessage, setRateMessage] = useState("");
  const invalidStoredDraft = storedDraft !== "" && storedDraft !== STORAGE_UNAVAILABLE && (() => {
    try {
      return !validDraft(JSON.parse(storedDraft) as unknown);
    } catch {
      return true;
    }
  })();
  const storageNotice = storageMessage || (storedDraft === STORAGE_UNAVAILABLE
    ? "Browser storage is unavailable. Inputs will not persist after you leave this page."
    : invalidStoredDraft ? "Saved planner data could not be read. Clear it to start a new plan." : "");

  useEffect(() => {
    void fetch("/api/currency-rates")
      .then(async (response) => {
        if (!response.ok) throw new Error(`Rate service returned ${response.status}`);
        const data = await response.json() as CurrencyRatePayload;
        if (!data || !["live", "manual-fallback", "unavailable"].includes(data.mode)
          || typeof data.rates !== "object" || !Array.isArray(data.assumptions)) {
          throw new Error("Rate service returned an invalid response");
        }
        setRateData(data);
        if (data.mode === "manual-fallback") setRateMessage("Daily rates were unavailable. The dated fallback may be stale.");
        if (data.mode === "live" && data.stale) setRateMessage("Stale rates. At least one quote is more than four days old.");
        if (data.mode === "unavailable") setRateMessage("No sufficiently recent trustworthy rate is available. Original currencies only.");
      })
      .catch((error: unknown) => setRateMessage(error instanceof Error ? error.message : "Rate service is unavailable."));
  }, []);

  const saveScenarios = (next: ScenarioDraft[]) => {
    const serialized = JSON.stringify(next);
    if (!writePlannerSnapshot(serialized)) {
      setStorageMessage("Browser storage could not save these inputs; keep a copy before leaving.");
    }
  };

  const reset = () => {
    try {
      clearPlannerSnapshot();
      setStorageMessage("");
    } catch {
      setStorageMessage("Browser storage could not clear the saved inputs.");
    }
  };

  return <>
    <Heading title="Plan the cost of studying as two"
      description="Compare two awards for a student and spouse. Use source-linked monthly living estimates where available and edit them to fit your household. Proof of funds is shown apart from spending." />
    <p className="workspace-notice">Plans are saved only in this browser, including for a signed-in owner. They are not sent to an account or database.</p>
    {storageNotice && <p role="status" className="workspace-notice">{storageNotice}</p>}
    <section className="planner-rates" aria-label="BDT conversion source">
      <p><strong>BDT conversion.</strong> Rate date: <time dateTime={rateData.rateDate ?? undefined}>{rateData.rateDate ?? "not available"}</time>
        {" · "}{rateData.mode === "live" ? "cached daily reference rates" : rateData.mode === "manual-fallback" ? "dated manual fallback" : "no trustworthy rate"}</p>
      <p>Source: <a href={rateData.sourceUrl}>{rateData.sourceName}</a></p>
      {rateMessage && <p role="status">{rateMessage}</p>}
      {rateData.assumptions.length > 0 && <details><summary>Rate assumptions</summary>
        <ul>{rateData.assumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}</ul>
      </details>}
      {rateData.mode === "unavailable" && <p>Original currency amounts are shown without a BDT estimate.</p>}
    </section>
    <div className="planner-scenarios">
      {scenarios.map((scenario, index) => <Scenario key={index} index={index + 1} draft={scenario} rateData={rateData}
        setDraft={(next) => saveScenarios(scenarios.map((item, itemIndex) => itemIndex === index ? next : item))} />)}
    </div>
    <div className="planner-actions"><button type="button" className="button" onClick={reset}>Clear browser plans</button></div>
    <p className="planner-disclaimer">Planning aid only. Costs, fees, scholarship terms, immigration rules and exchange rates can change. Confirm each value with its linked source before making a decision.</p>
  </>;
}
