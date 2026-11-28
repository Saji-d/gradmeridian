"use client";

import { useState } from "react";
import Link from "next/link";
import { Facts, TextList } from "@/components/editorial";
import { ShowMore } from "@/components/show-more";
import { countdown, describeDeadline, shortDeadline } from "@/lib/deadline";
import type { Scholarship } from "@/lib/scholarship-schema";
import { mandatoryStatus, matchSorts, sortMatches } from "./matching";
import { hasProfile } from "./profile";
import { useProfileStorage } from "./storage";

const regions = new Intl.DisplayNames(["en"], { type: "region" });

export function Matches({ awards, now: instant, spouseStatuses }: {
  awards: Scholarship[];
  now: string;
  spouseStatuses: Record<string, string>;
}) {
  const storage = useProfileStorage();
  const [ordering, setOrdering] = useState("alignment");
  if (!storage) return <p>Loading matches…</p>;
  const { profile, preferences } = storage.record;
  if (!hasProfile(profile)) {
    return <p className="empty">No profile is saved in {storage.account ? "your account" : "this browser"}. <Link href="/profile">Add profile details</Link> to
      compare awards, or <Link href="/scholarships">browse all scholarships</Link>.</p>;
  }
  const now = new Date(instant);
  const items = sortMatches(awards, profile, preferences, ordering, now, storage.account);
  return <>
    <div className="workspace-notice">
      <p>Open possibilities are listed first. Programme admission, funding suitability and spouse immigration each require a separate review.</p>
      <details className="disclosure">
        <summary>What matching reads</summary>
        <p>Reviewed rules check selected conditions for supported award cycles. Open the requirements below to see which conditions were checked and which still need verification.</p>
      </details>
    </div>
    <div className="workspace-form workspace-panel workspace-narrow">
      <label>Sort opportunities
        <select value={ordering} onChange={(event) => setOrdering(event.target.value)}>
          {Object.entries(matchSorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </div>
    {items.length === 0 && <p>No opportunities match your destination settings.</p>}
    <ShowMore noun="opportunities">{items.map(({ award, alignment, score, tier, requirements, completeness, applicable, fields, priority, closed, deadline, gaps, routeAvailable }) =>
      <article key={award.slug} className="workspace-panel match-card">
        <p className="row-meta">{regions.of(award.countryCode)} · {routeAvailable ? award.cycle?.label ?? "Cycle needs verification" : "Bangladesh route"}</p>
        <h2><Link href={`/scholarships/${award.slug}`}>{award.name}</Link></h2>
        <p className="match-status">
          <strong className="pill">{routeAvailable ? mandatoryStatus(requirements) : requirements[0].state === "unknown" ? "Citizenship needed" : "Route does not apply"}</strong>
          <span>{!routeAvailable ? "Deadline: check your local route" : closed ? "Recorded cycle closed" : deadline
            ? [`Deadline ${shortDeadline(award.cycle)}`, countdown(award.cycle, now), award.cycle?.tentative && "tentative"].filter(Boolean).join(", ")
            : "Deadline needs verification"}</span>
        </p>
        <p><strong>Funding suitability.</strong> {award.fundingType === "full"
          ? "The catalogue lists full student funding. Verify the award’s actual coverage and your household costs."
          : "Confirm the award’s coverage and your household costs."} <Link href="/planner">Compare costs</Link></p>
        <details>
          <summary>Spouse, visa and costs<span className="sr-only"> for {award.name}</span></summary>
          <p>Immigration information only; it does not change academic eligibility or scholarship funding.</p>
          <p><strong>Spouse visa status.</strong> <Link href={`/family#${award.countryCode}`}>{spouseStatuses[award.countryCode] ?? "Not researched"}</Link></p>
          <p>Living costs for two and a budget in taka are not calculated yet.</p>
        </details>
        <details>
          <summary>Requirements, gaps and documents<span className="sr-only"> for {award.name}</span></summary>
          <Facts items={[
          ["Mandatory eligibility", routeAvailable ? mandatoryStatus(requirements) : requirements[0].state === "unknown" ? "Citizenship needed" : "Route does not apply"],
          ["Profile alignment", tier > 0 ? "Not shown for closed or ineligible awards" : score == null ? "Unavailable"
            : `${alignment.results.filter(({ state }) => state === "satisfied").length} of ${alignment.results.filter(({ state }) => state !== "not applicable").length} documented preferences met`],
          ["Data completeness", `${completeness} of ${applicable} applicable mandatory checks resolved`],
          ["Deadline", !routeAvailable ? "Check your local route" : closed ? "Recorded cycle closed" : deadline
            ? [describeDeadline(award.cycle), countdown(award.cycle, now), award.cycle?.tentative && "Tentative"].filter(Boolean).join(" · ")
            : "Needs verification"],
        ]} />
        {(fields.length > 0 || Number.isFinite(priority)) && <p>
          {Number.isFinite(priority) && "Prioritized destination. "}
          {fields.length > 0 && `Preferred fields in this call: ${fields.join(", ")}.`}
        </p>}
          <p>{!routeAvailable ? "Check the provider for the route for your citizenship." : closed ? "Check the next call before preparing an application."
          : mandatoryStatus(requirements) === "Mandatory requirement unmet" ? "Check other routes or resolve the mandatory gap before applying."
          : "Review the official call and verify the unresolved criteria before applying."}</p>
          <h3>Mandatory requirements</h3>
          <ul>{requirements.map(({ label, state, reason, evidence }) => <li key={label}>
            <strong>{label} · {state}</strong> {reason} {evidence && <a href={evidence.url}>Official source ({evidence.cycle}, checked {evidence.reviewedOn})</a>}
          </li>)}</ul>
          <h3>Qualification gaps</h3>
          <p>{gaps.length ? gaps.map(({ label, state }) => `${label} (${state})`).join(", ") : "No gaps in the evaluated requirements."}</p>
          {gaps.some(({ label }) => label === "English proficiency") &&
            <p>Check the accepted English test pathways and prepare using the <Link href="/ielts">IELTS Academy</Link>.</p>}
          {routeAvailable && award.documents.some((doc) => /transcript|cv|recommenda|referee/i.test(doc)) &&
            <p>Prepare the academic or professional documents listed for this call.</p>}
          <h3>Alignment factors</h3>
          {alignment.results.length ? <ul>{alignment.results.map(({ label, reason, weight, evidence, state }) =>
            <li key={label}><strong>{label} · {state} · Weight {weight}</strong> {reason} <a href={evidence.url}>Official source ({evidence.cycle}, checked {evidence.reviewedOn})</a></li>)}</ul>
            : <p>Structured alignment evidence is unavailable for this cycle.</p>}
          <h3>Document checklist</h3>
          {routeAvailable ? <TextList items={award.documents} /> : <p>Check documents for your local route.</p>}
          <p className="workspace-inset"><a className="standalone" href={award.officialUrl}>Review the official call</a></p>
        </details>
      </article>)}</ShowMore>
  </>;
}
