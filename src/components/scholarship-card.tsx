import { AwardPersonalStatus } from "@/features/profile/catalogue-check";
import Link from "next/link";
import { BookmarkButton } from "./scholarship-bookmarks";
import { familyFor, spouseLabels, tone, workLabels } from "@/lib/family";
import { ArrowUpRight, TriangleAlert } from "lucide-react";
import { destination, formatDate, humanize } from "@/lib/catalog";
import { applicationWindow, countdown, deadlinePassed, shortDeadline, windowLabels } from "@/lib/deadline";
import { daysBetween, dhakaDate } from "@/lib/format-date";
import { eligibilityLabel } from "@/lib/scholarship-text";
import type { Scholarship } from "@/lib/scholarship-schema";
import { fundingForDisplay, feeText, stipendText, tuitionText, universityApplicationFee } from "@/lib/scholarship-funding";
import { ScholarshipFundingDetails } from "./scholarship-funding";

const support = /stipend|living|allowance/i;

function Fact({ label, value }: { label: string; value: string | null | undefined }) {
  return <div><dt>{label}</dt><dd className={value ? undefined : "unknown"}>{value || "Not verified"}</dd></div>;
}

export function ScholarshipCard({ item, now, universities, showCycle = false }: {
  item: Scholarship;
  now: Date;
  showCycle?: boolean;
  universities: { slug: string; name: string }[];
}) {
  const window = applicationWindow(item, now);
  const closed = deadlinePassed(item.cycle, now);
  const closes = item.cycle?.closes;
  const soon = !closed && closes ? daysBetween(dhakaDate(now), closes) <= 30 : false;
  const open = window === "Within recorded dates";
  const money = item.benefits.filter(({ label }) => support.test(label));
  const left = countdown(item.cycle, now);
  const spouse = familyFor(item.countryCode);
  const funding = fundingForDisplay(item.slug, item.officialUrl, item.tuitionCoveragePct, item.verifiedOn);
  const universityFee = universityApplicationFee(funding);

  const restriction = spouse?.upcomingRestriction;
  const eligibility = item.bangladeshEligibility && eligibilityLabel(item.bangladeshEligibility);

  return <article className="award award-card">
    <div className="award-head">
      <span className="award-code" aria-hidden="true">{item.countryCode}</span>
      <div>
        <h3 className="award-title"><Link href={`/scholarships/${item.slug}`} prefetch={false} id={`award-${item.slug}`}>{item.name}</Link></h3>
        <p className="award-where">{destination(item.countryCode)} · {universities.length ? universities.map(({ name }) => name).join(", ") : item.provider}</p>
      </div>
      <BookmarkButton slug={item.slug} name={item.name} />
    </div>
    <p className="award-status application-window">
      {showCycle && <span>{item.cycle ? `Catalogue cycle: ${item.cycle.label}` : "No dated catalogue cycle"}</span>}
      <span className={`pill${soon ? " pill-soon" : open ? " pill-open" : ""}`}>{window === "Scheduled" && item.cycle?.opens ? `Opens ${formatDate(item.cycle.opens)}` : windowLabels[window] ?? window}</span>
      {left && <strong>{left}</strong>}
      {shortDeadline(item.cycle) && <span className="muted">Deadline {shortDeadline(item.cycle)}</span>}
    </p>
    <AwardPersonalStatus award={item} today={dhakaDate(now)} />
    <dl className="award-stats">
      <Fact label="Funding" value={item.fundingType && humanize(item.fundingType)} />
      <Fact label="Tuition covered" value={tuitionText(funding)} />
      <Fact label="Stipend" value={stipendText(funding)} />
    </dl>
    <dl className="award-access">
      <Fact label="Bangladeshi applicants" value={eligibility} />
      <div><dt>Family</dt><dd className={spouse ? tone(spouse.spouseVisa.status).trim() : "unknown"}>
        {spouse ? spouseLabels[spouse.spouseVisa.status] : "Spouse visa not researched"}</dd></div>
      {spouse && <div><dt>Spouse work</dt><dd className={tone(spouse.workRights.status).trim()}>{workLabels[spouse.workRights.status]}</dd></div>}
    </dl>
    {(restriction || item.status === "needs_review") && <ul className="award-flags">
      {restriction && <li><TriangleAlert size={14} aria-hidden="true" />
        {restriction.status === "passed-not-in-force" ? "Family rule change passed, not in force" : "Family rule change proposed"}
        {restriction.effectiveDate ? ` · effective ${formatDate(restriction.effectiveDate)}` : " · date not confirmed"}</li>}
      {item.status === "needs_review" && <li><TriangleAlert size={14} aria-hidden="true" />Award needs review</li>}
    </ul>}
    <dl className="award-fees">
      <Fact label="University application fee" value={feeText(universityFee)} />
      <Fact label="Scholarship application fee" value={feeText(funding.scholarshipApplicationFee)} />
    </dl>
    <div className="award-footer">
      <details className="award-evidence">
        <summary>Details &amp; sources<span className="sr-only"> for {item.name}</span></summary>
        <p><span>Sources checked</span> {formatDate(item.verifiedOn)}{item.status === "needs_review" ? ", needs review" : ""}</p>
        <p>{item.summary}</p>
        {money.map(({ label, detail }) => <p key={label + detail}><strong>{label}.</strong> {detail}</p>)}
        <ScholarshipFundingDetails record={funding}
          universityNames={Object.fromEntries(universities.map(({ slug, name }) => [slug, name]))} />
        {item.cycle?.notes && <p><strong>Dates.</strong> {item.cycle.notes}</p>}
        {spouse && <p><strong>Spouse.</strong> {spouse.spouseVisa.summary} <a href={spouse.spouseVisa.sourceUrl ?? undefined}>Official source</a></p>}
        {restriction && <p><strong>{restriction.status === "passed-not-in-force" ? "Passed, not in force." : "Proposed restriction."}</strong> {restriction.text}{" "}
          {restriction.effectiveDate ? `Effective ${formatDate(restriction.effectiveDate)}.` : "Effective date not confirmed."}{" "}
          <a href={restriction.sourceUrl ?? undefined}>Official source</a></p>}
        {spouse && <p><Link href={`/family#${item.countryCode}`} prefetch={false}>All spouse and visa details</Link></p>}
        <p>Costs for two are unverified.</p>
        <p><Link href={`/scholarships/${item.slug}`} prefetch={false}>Full requirements and sources</Link></p>
      </details>
      <a className="award-official" href={item.applicationUrl ?? item.officialUrl} aria-describedby={`award-${item.slug}`}>{item.applicationUrl ? "Apply" : "Official page"}
        <ArrowUpRight size={15} aria-hidden="true" /></a>
    </div>
  </article>;
}
