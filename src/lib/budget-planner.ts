import { convertToBdt } from "./currency-rates";

export type BudgetPeriod = "one-time" | "monthly" | "yearly" | "program-total" | "unknown";
export type BudgetLine = {
  id: string;
  label: string;
  amount: number | null;
  currency: string | null;
  period: BudgetPeriod;
  sourceUrl: string | null;
  checkedOn: string | null;
  coveragePercent?: number | null;
  confirmed?: boolean;
};

export type BudgetEstimate = {
  complete: boolean;
  gapBdt: number | null;
  expensesBdt: number | null;
  fundingBdt: number | null;
  missing: string[];
};

function periodTotal(line: BudgetLine, months: number | null) {
  if (line.period === "one-time" || line.period === "program-total") return line.amount;
  if ((line.period === "monthly" || line.period === "yearly") && months && months > 0) {
    return line.period === "monthly" ? line.amount! * months : line.amount! * months / 12;
  }
  return null;
}

export function lineBdt(line: BudgetLine, months: number | null, rates: Record<string, number>) {
  if (line.amount === null || line.amount < 0 || !line.confirmed && line.confirmed !== undefined) return null;
  if (line.coveragePercent === null) return null;
  const total = periodTotal(line, months);
  if (total === null) return null;
  const remaining = line.coveragePercent === undefined
    ? total : total * (100 - line.coveragePercent) / 100;
  return line.currency ? convertToBdt(remaining, line.currency, rates) : null;
}

export function calculateBudget(
  expenses: BudgetLine[],
  funding: BudgetLine[],
  months: number | null,
  rates: Record<string, number>,
): BudgetEstimate {
  const missing: string[] = [];
  const sum = (lines: BudgetLine[]) => lines.reduce<number | null>((total, line) => {
    if (line.amount === null || !Number.isFinite(line.amount) || line.amount < 0) {
      missing.push(`${line.label}: amount not verified`);
      return null;
    }
    if (line.confirmed === false) {
      missing.push(`${line.label}: confirm this amount applies before counting it`);
      return null;
    }
    if (line.coveragePercent === null) {
      missing.push(`${line.label}: scholarship coverage is not verified`);
      return null;
    }
    if (line.period === "unknown") {
      missing.push(`${line.label}: payment period not verified`);
      return null;
    }
    const normalized = periodTotal(line, months);
    if (normalized === null) {
      missing.push(`${line.label}: enter the study duration in months`);
      return null;
    }
    const remaining = line.coveragePercent === undefined
      ? normalized : normalized * (100 - line.coveragePercent) / 100;
    const converted = line.currency ? convertToBdt(remaining, line.currency, rates) : null;
    if (converted === null) {
      missing.push(`${line.label}: no current BDT rate for ${line.currency ?? "its currency"}`);
      return null;
    }
    if (total === null) return null;
    const next = total + converted;
    if (!Number.isFinite(next)) {
      missing.push(`${line.label}: estimate exceeds the supported numeric range`);
      return null;
    }
    return next;
  }, 0);

  const expensesBdt = sum(expenses);
  const fundingBdt = sum(funding);
  const uniqueMissing = [...new Set(missing)];
  const complete = uniqueMissing.length === 0 && expensesBdt !== null && fundingBdt !== null;
  return {
    complete,
    gapBdt: complete ? expensesBdt! - fundingBdt! : null,
    expensesBdt: complete ? expensesBdt : null,
    fundingBdt: complete ? fundingBdt : null,
    missing: uniqueMissing,
  };
}
