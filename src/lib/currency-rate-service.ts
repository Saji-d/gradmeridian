import fallbackData from "../../data/seeds/currency-rates-fallback.json";
import {
  dailyBdtRates, dailyQuotes, rateAssumptions, rateIsFresh, type CurrencyRatePayload,
} from "./currency-rates";

const revalidate = 6 * 60 * 60;

const apiUrl = `https://api.frankfurter.dev/v2/rates?base=BDT&quotes=${dailyQuotes}`;
const fallback = fallbackData as {
  rateDate: string;
  sourceUrl: string;
  sourceName: string;
  unitsPerUSD: Record<string, number>;
};

function fallbackPayload(now = new Date()): CurrencyRatePayload {
  const units = fallback.unitsPerUSD;
  const rates = rateIsFresh(fallback.rateDate, now)
    ? Object.fromEntries(Object.entries(units).map(([currency, value]) => [currency, units.BDT / value]))
    : {};
  return {
    rateDate: Object.keys(rates).length ? fallback.rateDate : null,
    sourceName: fallback.sourceName,
    sourceUrl: fallback.sourceUrl,
    mode: Object.keys(rates).length ? "manual-fallback" : "unavailable",
    rates,
    stale: true,
    assumptions: rateAssumptions(),
  };
}

export async function getCurrencyRates() {
  try {
    const response = await fetch(apiUrl, {
      next: { revalidate },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) throw new Error("Rate request failed");
    const payload = dailyBdtRates(await response.json());
    if (payload && !payload.stale) return { payload, requestFailed: false };
    const backup = fallbackPayload();
    return { payload: payload && (!backup.rateDate || payload.rateDate! >= backup.rateDate) ? payload : backup, requestFailed: false };
  } catch {
    return { payload: fallbackPayload(), requestFailed: true };
  }
}
