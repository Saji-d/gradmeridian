import { AwardPersonalStatus } from "@/features/profile/catalogue-check";
import Link from "next/link";
import { BookmarkButton } from "./scholarship-bookmarks";
import { FamilySummary } from "./family-details";
import { familyFor } from "@/lib/family";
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

  return <article className="award">
    <div className="award-head">
      <div>
        <h3 className="award-title"><Link href={`/scholarships/${item.slug}`} prefetch={false}>{item.name}</Link></h3>
        <p className="award-where">{destination(item.countryCode)}, {universities.length ? universities.map(({ name }) => name).join(", ") : item.provider}</p>
      </div>
      <BookmarkButton slug={item.slug} name={item.name} />
      <p className="award-status application-window">
        {showCycle && <span>{item.cycle ? `Catalogue cycle: ${item.cycle.label}` : "No dated catalogue cycle"}</span>}
        <span className={`pill${soon ? " pill-soon" : open ? " pill-open" : ""}`}>{window === "Scheduled" && item.cycle?.opens ? `Opens ${formatDate(item.cycle.opens)}` : windowLabels[window] ?? window}</span>
        {shortDeadline(item.cycle) && <span>Deadline {shortDeadline(item.cycle)}</span>}
        {left && <strong>{left}</strong>}
      </p>
    </div>
    <AwardPersonalStatus award={item} today={dhakaDate(now)} />
    <dl className="key-facts">
      <Fact label="Funding" value={item.fundingType && humanize(item.fundingType)} />
      <Fact label="Tuition covered" value={tuitionText(funding)} />
      <Fact label="Stipend" value={stipendText(funding)} />
      <Fact label="Bangladeshi applicants" value={item.bangladeshEligibility && eligibilityLabel(item.bangladeshEligibility)} />
      <Fact label="University application fee" value={feeText(universityFee)} />
      <Fact label="Scholarship application fee" value={feeText(funding.scholarshipApplicationFee)} />
    </dl>
    <div className="award-footer">
      {spouse ? <FamilySummary record={spouse} compact /> : <p className="award-status"><span className="pill">Spouse visa not researched</span></p>}
      <p className="award-household muted">Costs for two are unverified.{item.status === "needs_review" && " Award needs review."}</p>
      <details className="award-evidence">
        <summary>Sources &amp; Verification<span className="sr-only"> for {item.name}</span></summary>
        <p><span>Sources checked</span> {formatDate(item.verifiedOn)}{item.status === "needs_review" ? ", needs review" : ""}</p>
        <p>{item.summary}</p>
        {money.map(({ label, detail }) => <p key={label + detail}><strong>{label}.</strong> {detail}</p>)}
        <ScholarshipFundingDetails record={funding}
          universityNames={Object.fromEntries(universities.map(({ slug, name }) => [slug, name]))} />
        {item.cycle?.notes && <p><strong>Dates.</strong> {item.cycle.notes}</p>}
        {spouse && <p><strong>Spouse.</strong> {spouse.spouseVisa.summary} <Link href={`/family#${item.countryCode}`} prefetch={false}>All spouse and visa details</Link></p>}
        <p><Link href={`/scholarships/${item.slug}`} prefetch={false}>Full requirements and sources</Link></p>
      </details>
    </div>
  </article>;
}
