import { getCurrencyRates } from "@/lib/currency-rate-service";

export async function GET() {
  const { payload, requestFailed } = await getCurrencyRates();
  return Response.json(payload, requestFailed ? { headers: { "X-Rate-Source": "manual-fallback" } } : undefined);
}
