export type CurrencyRatePayload = {
  rateDate: string | null;
  sourceName: string;
  sourceUrl: string;
  mode: "live" | "manual-fallback" | "unavailable";
  rates: Record<string, number>;
  assumptions: string[];
  stale?: boolean;
};

const assumptions = [
  "Treasury reports foreign-currency units per US dollar; estimated BDT per currency unit is the BDT-per-USD rate divided by that currency's units-per-USD rate.",
  "These quarterly government reporting rates are estimates, not retail exchange quotes; bank fees and exchange spreads are not included.",
  "USD uses the identity 1 USD = 1 USD. This is a unit conversion assumption, not a quoted rate.",
];

export function rateIsFresh(rateDate: string, now = new Date()) {
  const parsed = dateValue(rateDate);
  return Number.isFinite(parsed)
    && parsed <= now.getTime()
    && now.getTime() - parsed <= 180 * 24 * 60 * 60 * 1000;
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

export const dailyQuotes = "AED,AUD,CAD,CHF,EUR,GBP,HUF,JPY,KRW,SAR,SEK,TRY,USD";
export const dailySourceUrl = "https://frankfurter.dev/";

function dateValue(date: string) {
  const parsed = Date.parse(date + "T00:00:00Z");
  return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === date ? parsed : NaN;
}

export function dailyBdtRates(payload: unknown, now = new Date()): CurrencyRatePayload | null {
  if (!Array.isArray(payload)) return null;
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Dhaka" }).format(now);
  const rates: Record<string, number> = { BDT: 1 };
  let oldest = today;
  for (const quote of dailyQuotes.split(",")) {
    const row = payload.find((item) => item?.base === "BDT" && item.quote === quote);
    if (typeof row?.date !== "string" || !Number.isFinite(dateValue(row.date)) || row.date > today
      || typeof row.rate !== "number" || !Number.isFinite(row.rate) || row.rate <= 0
      || !Number.isFinite(1 / row.rate)) return null;
    rates[quote] = 1 / row.rate;
    if (row.date < oldest) oldest = row.date;
  }
  return {
    rateDate: oldest,
    stale: dateValue(today) - dateValue(oldest) > 4 * 86_400_000,
    sourceName: "Frankfurter",
    sourceUrl: dailySourceUrl,
    mode: "live",
    rates,
    assumptions: [
      "Frankfurter blends reference rates from institutions. Each quote is inverted to give BDT per unit of the original currency.",
      "Currencies can update on different days. The date shown is the oldest quote used in this set.",
      "These estimates exclude bank fees and exchange spreads.",
    ],
  };
}
