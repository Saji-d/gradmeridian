import Link from "next/link";
import { Heading } from "@/components/editorial";
import { destination, formatDate } from "@/lib/catalog";
import { getCurrencyRates } from "@/lib/currency-rate-service";
import { convertToBdt } from "@/lib/currency-rates";
import { money, spouseLabels, togetherLabels, workLabels } from "@/lib/family";
import { familyShortlist } from "@/lib/family-shortlist";
import { stipendText, universityApplicationFee } from "@/lib/scholarship-funding";

export const metadata = { title: "Spouse-friendly and fully funded shortlist" };

export default async function FamilyShortlistPage() {
  const entries = familyShortlist();
  const { payload } = await getCurrencyRates();

  return <>
    <Heading title="Spouse-friendly and fully funded shortlist"
      description="Master’s awards with verified full student tuition and a living stipend, a documented spouse route, and at least one sourced living-cost estimate for two." />
    <p className="workspace-notice">Eligibility, admission, residence permission and affordability need separate checks. An award can fund the student while the couple still has a funding gap.</p>
    {payload.rateDate
      ? <details className="planner-rates">
        <summary>BDT conversion · {payload.stale ? "stale rates · " : ""}{formatDate(payload.rateDate)}</summary>
        <p><a href={payload.sourceUrl}>{payload.sourceName}</a>. {payload.assumptions.join(" ")}</p>
      </details>
      : <p className="workspace-notice">BDT rates are unavailable. Costs are shown in their source currencies.</p>}
    {entries.length === 0 && <p>No bundled awards currently meet all three evidence requirements.</p>}
    {entries.map(({ award, family, funding, university, benchmarks }) => {
      const missing = benchmarks.filter(({ cost }) => cost === null).map(({ label }) => label);
      const unknownFees = [
        universityApplicationFee(funding).status === "unknown" ? "university application fee" : "",
        funding.scholarshipApplicationFee.status === "unknown" ? "scholarship application fee" : "",
      ].filter(Boolean);
      return <article key={award.slug} className="workspace-panel detail-section shortlist-entry">
        <h2><Link href={`/scholarships/${award.slug}`}>{award.name}</Link></h2>
        <p>{destination(award.countryCode)}</p>
        <div className="shortlist-columns"><section>
        <h3>Award and spouse route</h3>
        <p><strong>Student funding.</strong>{" "}
          {funding.tuitionCoverage.sourceUrl && <a href={funding.tuitionCoverage.sourceUrl}>Full tuition</a>}
          {" and "}{funding.stipend.sourceUrl && <a href={funding.stipend.sourceUrl}>{stipendText(funding)}</a>}.
          {" "}{funding.stipend.detail}{" "}
          {funding.tuitionCoverage.verifiedOn && <>Tuition checked {formatDate(funding.tuitionCoverage.verifiedOn)}. </>}
          {funding.stipend.verifiedOn && <>Stipend checked {formatDate(funding.stipend.verifiedOn)}.</>}</p>
        {funding.stipend.variants.length > 0 && <ul>{funding.stipend.variants.map((variant) =>
          <li key={variant.scope}>{variant.scope} · <a href={variant.sourceUrl}>{money(variant.amount, variant.currency)}
            {variant.maximumAmount === null ? "" : `–${money(variant.maximumAmount, variant.currency)}`}</a>
            {" "}{variant.period === "program-total" ? "total" : `per ${variant.period}`}.</li>)}</ul>}
        <p><strong>Spouse route.</strong>{" "}
          {family.spouseVisa.sourceUrl && <a href={family.spouseVisa.sourceUrl}>{spouseLabels[family.spouseVisa.status]}</a>}.
          {" "}{family.spouseVisa.summary} Reviewed {formatDate(family.reviewedOn)}.</p>
        <p><strong>Application timing.</strong> {togetherLabels[family.together.status]}. {family.together.summary}</p>
        <p><strong>Spouse work.</strong>{" "}
          {family.workRights.sourceUrl
            ? <a href={family.workRights.sourceUrl}>{workLabels[family.workRights.status]}</a>
            : workLabels[family.workRights.status]}. {family.workRights.summary}</p>
        <p><strong>Family award support.</strong>{" "}
          {funding.familyAllowance.status === "unknown" ? "Unverified." : funding.familyAllowance.detail}
          {funding.familyAllowance.verifiedOn && funding.familyAllowance.sourceUrl
            && <> <a href={funding.familyAllowance.sourceUrl}>Award evidence</a>.</>}</p>
        {unknownFees.length > 0 && <p><strong>Fees still unknown.</strong> {unknownFees.join(", ")}.</p>}
        </section><section className="shortlist-costs">
        <h3>Monthly costs for two{university ? ` · ${university.name} and destination benchmarks` : ""}</h3>
        <ul>{benchmarks.map(({ label, cost }) => {
          if (!cost) return null;
          const bdt = convertToBdt(cost.amount, cost.currency, payload.rates);
          return <li key={label}><strong>{label}.</strong> {money(cost.amount, cost.currency)}
            {bdt === null ? "" : ` (≈ ${money(Math.round(bdt), "BDT")})`}.
            {" "}<a href={cost.sourceUrl}>Source checked {formatDate(cost.accessedOn)}</a>. {cost.note}</li>;
        })}</ul>
        {missing.length > 0 && <p><strong>Monthly costs still unknown.</strong> {missing.join(", ")}.</p>}
        </section></div>
      </article>;
    })}
    <p className="workspace-notice">Awards follow destination priority, then name. Use the planner to compare your own quotes.</p>
    <nav aria-label="Related pages"><div className="chips">
      <Link className="chip" href="/scholarships">All scholarships</Link>
      <Link className="chip" href="/family">Spouse and visa evidence</Link>
      <Link className="chip" href="/planner">Plan a budget for two</Link>
    </div></nav>
  </>;
}
