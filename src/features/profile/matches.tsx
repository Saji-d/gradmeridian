"use client";

import { useState } from "react";
import Link from "next/link";
import { Facts, TextList } from "@/components/editorial";
import { formatDate } from "@/lib/format-date";
import type { Scholarship } from "@/lib/scholarship-schema";
import { mandatoryStatus, matchSorts, sortMatches } from "./matching";
import { useProfileStorage } from "./storage";

export function Matches({ awards, today }: { awards: Scholarship[]; today: string }) {
  const storage = useProfileStorage();
  const [ordering, setOrdering] = useState("alignment");
  if (!storage) return <p>Loading browser matches…</p>;
  const { profile, preferences } = storage.record;
  const items = sortMatches(awards, profile, preferences, ordering, today);
  return <>
    {!Object.values(profile).some((value) => value != null) &&
      <p className="workspace-notice">Add profile details to evaluate requirements and see alignment where source evidence supports it.</p>}
    <div className="workspace-form workspace-panel workspace-narrow">
      <label>Sort opportunities
        <select value={ordering} onChange={(event) => setOrdering(event.target.value)}>
          {Object.entries(matchSorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </div>
    {items.length === 0 && <p>No opportunities match your destination settings.</p>}
    {items.map(({ award, alignment, requirements, completeness, applicable, fields, priority, closed, deadline, gaps, routeAvailable }) =>
      <article key={award.slug} className="workspace-panel match-card">
        <p className="row-meta">{award.countryCode} · {routeAvailable ? award.cycle?.label ?? "Cycle needs verification" : "Bangladesh route"}</p>
        <h2><Link href={`/scholarships/${award.slug}`}>{award.name}</Link></h2>
        <Facts items={[
          ["Mandatory eligibility", routeAvailable ? mandatoryStatus(requirements) : requirements[0].state === "unknown" ? "Citizenship needed" : "Route does not apply"],
          ["Profile alignment", alignment.score == null ? "Unavailable" : `${alignment.score}% of documented factors`],
          ["Data completeness", `${completeness} of ${applicable} applicable mandatory checks resolved`],
          ["Deadline", !routeAvailable ? "Check your local route" : closed ? "Recorded cycle closed" : deadline ? formatDate(deadline) : "Needs verification"],
        ]} />
        {(fields.length > 0 || Number.isFinite(priority)) && <p>
          {Number.isFinite(priority) && "Prioritized destination. "}
          {fields.length > 0 && `Preferred fields in this call: ${fields.join(", ")}.`}
        </p>}
        <p>{!routeAvailable ? "Check the provider for the route for your citizenship." : closed ? "Check the next call before preparing an application."
          : mandatoryStatus(requirements) === "Mandatory requirement unmet" ? "Check other routes or resolve the mandatory gap before applying."
          : "Review the official call and verify the unresolved criteria before applying."}</p>
        <details className="workspace-inset">
          <summary>Requirements, gaps and documents</summary>
          <h3>Mandatory requirements</h3>
          <ul>{requirements.map(({ label, state, reason, evidence }) => <li key={label}>
            <strong>{label} · {state}</strong> {reason} {evidence && <a href={evidence.url}>Official evidence</a>}
          </li>)}</ul>
          <h3>Qualification gaps</h3>
          <p>{gaps.length ? gaps.map(({ label, state }) => `${label} (${state})`).join(", ") : "No gaps in the evaluated requirements."}</p>
          {gaps.some(({ label }) => label === "English proficiency") &&
            <p>Check the accepted English test pathways and prepare using the <Link href="/ielts">IELTS Academy</Link>.</p>}
          {routeAvailable && award.documents.some((doc) => /transcript|cv|recommenda|referee/i.test(doc)) &&
            <p>Prepare the academic or professional documents listed for this call.</p>}
          <h3>Alignment factors</h3>
          {alignment.results.length ? <ul>{alignment.results.map(({ label, reason, weight, evidence, state }) =>
            <li key={label}><strong>{label} · {state} · Weight {weight}</strong> {reason} <a href={evidence.url}>Official evidence</a></li>)}</ul>
            : <p>Structured alignment evidence is unavailable for this cycle.</p>}
          <h3>Document checklist</h3>
          {routeAvailable ? <TextList items={award.documents} /> : <p>Check documents for your local route.</p>}
          <p className="workspace-inset"><a href={award.officialUrl}>Review the official call</a></p>
        </details>
      </article>)}
  </>;
}
