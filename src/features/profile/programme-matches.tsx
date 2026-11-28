"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ShowMore } from "@/components/show-more";
import type { AcademicCatalog } from "@/lib/academic-schema";
import type { CurrencyRatePayload } from "@/lib/currency-rates";
import { familyFor, spouseLabels, workLabels } from "@/lib/family";
import { preparationBySlug, preparationWindow } from "@/lib/intake-preparation";
import { feeText, fundingFor, stipendText, tuitionText } from "@/lib/scholarship-funding";
import type { Scholarship } from "@/lib/scholarship-schema";
import { displayNumber, estimateScenario } from "@/features/planner/estimate";
import { plannerSchema, plannerSlots } from "@/features/planner/record";
import { useAccountMode } from "@/features/sync/account";
import { entry } from "@/features/sync/store";
import { dhakaDate } from "@/lib/format-date";
import { evaluate } from "./matching";
import { compareAcademicGrade, compareIelts, rankedProgrammes } from "./programme-matching";
import { useProfileStorage } from "./storage";

function Check({ label, state = "unknown", children }: { label: string; state?: string; children: ReactNode }) {
  return <li><strong>{label} · {state}</strong> {children}</li>;
}

export function ProgrammeMatches({ catalogue, awards, rates, now }: {
  catalogue: AcademicCatalog; awards: Scholarship[]; rates: CurrencyRatePayload | null; now: string;
}) {
  const storage = useProfileStorage();
  const mode = useAccountMode();
  if (!storage?.account) return null;
  const { profile, preferences } = storage.record;
  const saved = mode === "account" ? entry("planner") : undefined;
  const parsed = plannerSchema.safeParse(saved?.value);
  const plans = parsed.success && !saved?.unreadable ? plannerSlots.map((slot) => parsed.data[slot]) : [];
  const items = rankedProgrammes(catalogue, profile ?? {}, preferences);
  const wantsFullFunding = profile?.fundingPreferences?.some((value) => /\bfull(?:y)? (?:funding|funded)\b/i.test(value));
  const today = dhakaDate(new Date(now));
  const bySlug = new Map(awards.map((award) => [award.slug, award]));

  return <section aria-labelledby="programme-matches">
    <h2 id="programme-matches">2028 programme shortlist</h2>
    <p>{items.length} programmes match your fields and destination settings. Published requirements are preparation references unless the provider confirms 2028 terms.</p>
    {!items.length && <p>Review your destination settings to see additional programmes.</p>}
    <ShowMore noun="programmes" step={6}>{items.map(({ programme, university, discipline, preferred }) => {
      const destination = familyFor(university.countryCode);
      const grade = compareAcademicGrade(programme, profile ?? {});
      const ielts = compareIelts(programme.englishRequirement, profile ?? {});
      const linked = (programme.scholarshipSlugs ?? []).flatMap((slug) => {
        const award = bySlug.get(slug);
        return award ? [award] : [];
      });
      const budget = plans.find((plan) => plan.universitySlug === university.slug &&
        programme.durationMonths != null && Number(plan.months) === programme.durationMonths &&
        linked.some(({ slug }) => slug === plan.awardSlug));
      const estimate = budget && rates ? estimateScenario(budget, rates.rates) : null;
      return <article key={programme.slug} className="workspace-panel match-card">
        <p className="row-meta">{university.name} · {discipline}</p>
        <h3><Link href={`/programs/${programme.slug}`}>{programme.name}</Link></h3>
        <details>
          <summary>Eligibility and preparation<span className="sr-only"> for {programme.name} at {university.name}</span></summary>
          <ul>
            <Check label="Field preference" state={preferred ? "satisfied" : "related field"}>Compare the curriculum with your career plans.</Check>
            <Check label="2028 admissions">Check the programme’s official application window and entry requirements.</Check>
            <Check label="Academic entry" state={profile?.bachelorDegree ? "unknown" : "missing"}>
              {programme.academicRequirement ?? "Confirm accepted degrees, transcript credits and grade equivalency with admissions."} Prepare transcripts and module descriptions.
            </Check>
            {grade && <Check label="Academic grade" state={grade.state}>{grade.reason}</Check>}
            <Check label="Experience" state={profile?.experienceMonths == null && !profile?.researchExperience?.length && !profile?.employmentHistory?.length && !profile?.relevantFullTimeExperienceMonths ? "missing" : "unknown"}>
              {programme.researchNote ?? "Check whether professional experience, research or supervisor approval is required."} Prepare a CV and relevant evidence.
            </Check>
            <Check label="IELTS reference bands" state={ielts?.state}>{programme.englishRequirement ?? "Confirm the accepted English evidence."} {ielts?.reason} <Link href="/ielts">IELTS Academy</Link></Check>
            <Check label="Bangladesh route">{profile?.nationality === "BD" ? "Check Bangladesh-specific credential and citizenship rules." : "Confirm your citizenship and the relevant credential equivalencies."}</Check>
            <Check label="2028 application fee">{programme.applicationFeeNote ? `Published reference: ${programme.applicationFeeNote}` : "Check programme charges and available fee waivers."}</Check>
            <Check label="Spouse visa">{destination ? <a href={destination.spouseVisa.sourceUrl ?? undefined}>{spouseLabels[destination.spouseVisa.status]}</a> : "Country evidence is pending."} <Link href={`/family#${university.countryCode}`}>Check the route for this degree</Link>.</Check>
            <Check label="Spouse work rights">{destination ? <a href={destination.workRights.sourceUrl ?? undefined}>{workLabels[destination.workRights.status]}</a> : "Country evidence is pending."} {university.countryCode === "CA" && programme.durationMonths != null && `The listed ${programme.durationMonths}-month duration ${programme.durationMonths >= 16 ? "reaches" : "falls below"} the current 16-month threshold for the master’s route. Confirm the duration on the admission documents and check exceptions and 2028 rules.`} <Link href={`/family#${university.countryCode}`}>Review applicable conditions</Link>.</Check>
            <Check label="Two-person affordability">{estimate?.gapBdt != null && rates?.rateDate
              ? `A saved plan for this institution, duration and award estimates a household ${estimate.gapBdt < 0 ? "surplus" : "funding gap"} of BDT ${displayNumber(Math.abs(estimate.gapBdt))}, using ${rates.sourceName} rates dated ${rates.rateDate}. Verify that the inputs apply to this programme.`
              : "Prepare a two-person budget covering tuition, fees, housing, travel and available support."} <Link href="/planner">Household planner</Link>.</Check>
            <Check label="2028 funding">{linked.length ? "Review the linked award scopes below and confirm the new call." : "Ask the university about funding for this specific programme."}
              {wantsFullFunding && " Your preference is full funding. Confirm that the award includes both tuition and student living costs."}</Check>
          </ul>
          {linked.length > 0 && <ul>{linked.map((award) => {
            const historical = evaluate(award, profile ?? {}, today);
            const evidence = fundingFor(award.slug, award.officialUrl);
            const preparation = preparationBySlug.get(award.slug);
            const window = preparation && preparationWindow(preparation);
            return <li key={award.slug}>
              <details>
                <summary>{award.name}</summary>
                <p>{window?.status === "confirmed"
                  ? <>Official 2028 funding dates: {window.cycles.map((cycle) => <a key={cycle.id} href={cycle.source}>{cycle.closes ?? cycle.opens} ({cycle.intake}) </a>)}</>
                  : window?.status === "tentative" ? `Tentative planning window: ${window.estimate.window}` : "2028 funding dates are pending."}</p>
                {wantsFullFunding && /^(full|full funding)$/i.test(award.fundingType ?? "") &&
                  <p>The catalogue lists full student funding for this award. Check actual coverage, including any costs for your spouse.</p>}
                <p>Recorded funding reference: {tuitionText(evidence)} · {stipendText(evidence)} · Award application fee: {feeText(evidence.scholarshipApplicationFee)}.</p>
                <p>Eligibility reference for {award.cycle?.label ?? "the recorded call"}</p>
                <ul>{historical.requirements.map(({ label, state, reason }) =>
                  <Check key={label} label={label} state={state}>{reason}</Check>)}</ul>
                {preparation?.guidance && <p>{preparation.guidance}</p>}
                <Link href={`/scholarships/${award.slug}`}>Award details</Link>{" · "}<a href={award.officialUrl}>Official award source</a>
              </details>
            </li>;
          })}</ul>}
          <p>{programme.documentsNote ?? "Prepare transcripts, English evidence and the documents listed by the programme."} <a href={programme.applicationUrl ?? programme.url}>Official admissions reference</a></p>
        </details>
      </article>;
    })}</ShowMore>
  </section>;
}
