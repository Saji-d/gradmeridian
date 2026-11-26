export const currencySourceNames = {
  AUD: "Australia-Dollar",
  BDT: "Bangladesh-Taka",
  CAD: "Canada-Dollar",
  CHF: "Switzerland-Franc",
  EUR: "Euro Zone-Euro",
  GBP: "United Kingdom-Pound",
  JPY: "Japan-Yen",
  SAR: "Saudi Arabia-Riyal",
  SEK: "Sweden-Krona",
  TRY: "Turkey-New Lira",
  USD: "United States-Dollar",
} as const;

export type CurrencyCode = keyof typeof currencySourceNames;

export type CurrencyRatePayload = {
  rateDate: string | null;
  sourceName: string;
  sourceUrl: string;
  mode: "live" | "manual-fallback" | "unavailable";
  rates: Record<string, number>;
  assumptions: string[];
};

export type TreasuryRateRow = {
  country_currency_desc?: unknown;
  exchange_rate?: unknown;
  record_date?: unknown;
};

const sourceUrl = "https://fiscaldata.treasury.gov/datasets/treasury-reporting-rates-exchange/";
const sourceName = "U.S. Treasury Fiscal Data — Treasury Reporting Rates of Exchange";
const assumptions = [
  "Treasury reports foreign-currency units per US dollar; estimated BDT per currency unit is the BDT-per-USD rate divided by that currency's units-per-USD rate.",
  "These quarterly government reporting rates are estimates, not retail exchange quotes; bank fees and exchange spreads are not included.",
  "USD uses the identity 1 USD = 1 USD. This is a unit conversion assumption, not a quoted rate.",
];

export function rateIsFresh(rateDate: string, now = new Date()) {
  const parsed = Date.parse(`${rateDate}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(rateDate)
    && Number.isFinite(parsed)
    && parsed <= now.getTime()
    && now.getTime() - parsed <= 180 * 24 * 60 * 60 * 1000;
}

export function deriveBdtRates(rows: TreasuryRateRow[], now = new Date()) {
  const dates = rows.map(({ record_date }) => record_date)
    .filter((date): date is string => typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date));
  const rateDate = dates.toSorted().at(-1) ?? null;
  if (!rateDate || !rateIsFresh(rateDate, now)) return null;

  const unitsPerUsd: Record<string, number> = { USD: 1 };
  for (const [code, sourceName] of Object.entries(currencySourceNames)) {
    if (code === "USD") continue;
    const row = rows.find((entry) => entry.country_currency_desc === sourceName && entry.record_date === rateDate);
    const value = typeof row?.exchange_rate === "number" || typeof row?.exchange_rate === "string"
      ? Number(row.exchange_rate) : Number.NaN;
    if (!Number.isFinite(value) || value <= 0) return null;
    unitsPerUsd[code] = value;
  }
  const bdtPerUsd = unitsPerUsd.BDT;
  return Object.fromEntries(Object.entries(unitsPerUsd).map(([code, value]) => [code, bdtPerUsd / value]));
}

export function convertToBdt(amount: number, currency: string, rates: Record<string, number>) {
  if (!Number.isFinite(amount) || amount < 0) return null;
  if (amount === 0) return 0;
  const rate = rates[currency];
  if (!Number.isFinite(rate) || rate <= 0) return null;
  const converted = amount * rate;
  return Number.isFinite(converted) ? converted : null;
}

export function rateAssumptions() {
  return assumptions;
}

export { sourceName as currencyRateSourceName, sourceUrl as currencyRateSourceUrl };
