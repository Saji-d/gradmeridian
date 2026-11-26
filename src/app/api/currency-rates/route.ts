import fallbackData from "../../../../data/seeds/currency-rates-fallback.json";
import {
  currencyRateSourceName, currencyRateSourceUrl, deriveBdtRates, rateAssumptions, rateIsFresh,
  type CurrencyRatePayload, type TreasuryRateRow,
} from "@/lib/currency-rates";

export const revalidate = 86_400;

const apiUrl = "https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/od/rates_of_exchange?fields=country_currency_desc,exchange_rate,record_date&sort=-record_date&page%5Bsize%5D=1000";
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
    assumptions: rateAssumptions(),
  };
}

export async function GET() {
  try {
    const response = await fetch(apiUrl, {
      next: { revalidate },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) throw new Error(`Treasury exchange-rate request failed: ${response.status}`);
    const payload: { data?: TreasuryRateRow[] } = await response.json();
    if (!Array.isArray(payload.data)) throw new Error("Treasury exchange-rate response has no data rows");
    const rates = deriveBdtRates(payload.data);
    const rateDate = payload.data.map(({ record_date }) => record_date)
      .filter((date): date is string => typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date))
      .toSorted().at(-1) ?? null;
    if (!rates || !rateDate) throw new Error("Treasury exchange-rate response is incomplete or stale");
    return Response.json({
      rateDate,
      sourceName: currencyRateSourceName,
      sourceUrl: currencyRateSourceUrl,
      mode: "live",
      rates,
      assumptions: rateAssumptions(),
    } satisfies CurrencyRatePayload);
  } catch {
    return Response.json(fallbackPayload(), { headers: { "X-Rate-Source": "manual-fallback" } });
  }
}
