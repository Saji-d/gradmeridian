import { canadaBudgetSource, studyFunds } from "@/lib/canada-study";
import { convertToBdt, type CurrencyRatePayload } from "@/lib/currency-rates";
import { money } from "@/lib/family";
import { livingCost } from "@/lib/living-costs";

export function CanadianCosts({ university, rates }: { university: string; rates: CurrencyRatePayload | null }) {
  const costs = [
    { label: "Food", value: livingCost("CA", university, "food") },
    { label: "Local transport", value: livingCost("CA", university, "transport") },
    { label: "Insurance", value: livingCost("CA", university, "insurance") },
  ];
  const proof = studyFunds("CA", university).find(({ applies }) => applies === "both");
  const estimate = (amount: number, currency: string) => {
    const bdt = rates?.rateDate ? convertToBdt(amount, currency, rates.rates) : null;
    return bdt === null ? money(amount, currency) : `${money(amount, currency)} (≈ ${money(bdt, "BDT")})`;
  };
  return <>
    <p><a href={canadaBudgetSource}>EduCanada monthly reference for two</a>. These estimates use the midpoint of each single-student range twice.</p>
    <ul>{costs.map(({ label, value }) => <li key={label}>{label} {value ? estimate(value.amount, value.currency) : "needs verification"}.</li>)}</ul>
    <p>Confirm the actual spouse insurance premium. Add a household rent quote, tuition, application and visa fees, travel and other costs before comparing funding. Budget without expected spouse income.</p>
    {proof && <p><strong>Separate proof of funds for two.</strong> <a href={proof.sourceUrl}>{estimate(proof.amount, proof.currency)} a year</a>. {proof.note} Recheck the 2028 thresholds.</p>}
    {rates?.rateDate && <p>BDT estimates use {rates.sourceName} rates dated {rates.rateDate}.</p>}
  </>;
}
