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
import { FundingEvidence, ScholarshipFundingDetails } from "./scholarship-funding";

const support = /stipend|living|allowance/i;

function Fact({ label, value, missing = "Not verified", sourceUrl, verifiedOn }: {
  label: string;
  value: string | null | undefined;
  missing?: string;
  sourceUrl?: string | null;
  verifiedOn?: string | null;
}) {
  return <div><dt>{label}</dt>
    <dd className={value ? undefined : "unknown"}><span>{value || missing}</span>
      {sourceUrl !== undefined && <FundingEvidence sourceUrl={sourceUrl} verifiedOn={verifiedOn ?? null} />}
    </dd>
  </div>;
}

export function ScholarshipCard({ item, now, universities }: {
  item: Scholarship;
  now: Date;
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
    </div>
    <p className="award-status">
      <span className={`pill${soon ? " pill-soon" : open ? " pill-open" : ""}`}>{window === "Scheduled" && item.cycle?.opens ? `Opens ${formatDate(item.cycle.opens)}` : windowLabels[window] ?? window}</span>
      {shortDeadline(item.cycle) && <span>Deadline {shortDeadline(item.cycle)}</span>}
      {left && <strong>{left}</strong>}
    </p>
    <AwardPersonalStatus award={item} today={dhakaDate(now)} />
    <dl className="key-facts">
      <Fact label="Funding" value={item.fundingType && humanize(item.fundingType)} />
      <Fact label="Tuition covered" value={tuitionText(funding)} sourceUrl={funding.tuitionCoverage.sourceUrl}
        verifiedOn={funding.tuitionCoverage.verifiedOn} />
      <Fact label="Stipend" value={stipendText(funding)} sourceUrl={funding.stipend.sourceUrl}
        verifiedOn={funding.stipend.verifiedOn} />
      <Fact label="Bangladeshi applicants" value={item.bangladeshEligibility && eligibilityLabel(item.bangladeshEligibility)} />
      <Fact label="University application fee" value={feeText(universityFee)} sourceUrl={universityFee.sourceUrl}
        verifiedOn={universityFee.verifiedOn} />
      <Fact label="Scholarship application fee" value={feeText(funding.scholarshipApplicationFee)}
        sourceUrl={funding.scholarshipApplicationFee.sourceUrl} verifiedOn={funding.scholarshipApplicationFee.verifiedOn} />
      <Fact label="Sources checked" value={`${formatDate(item.verifiedOn)}${item.status === "needs_review" ? ", needs review" : ""}`} />
    </dl>
    {spouse ? <FamilySummary record={spouse} compact /> : <p className="award-status"><span className="pill">Spouse visa not researched</span></p>}
    <details>
      <summary>Details<span className="sr-only"> for {item.name}</span></summary>
      <p>{item.summary}</p>
      {money.map(({ label, detail }) => <p key={label + detail}><strong>{label}.</strong> {detail}</p>)}
      <ScholarshipFundingDetails record={funding}
        universityNames={Object.fromEntries(universities.map(({ slug, name }) => [slug, name]))} />
      {item.cycle?.notes && <p><strong>Dates.</strong> {item.cycle.notes}</p>}
      {spouse && <p><strong>Spouse.</strong> {spouse.spouseVisa.summary} <Link href={`/family#${item.countryCode}`} prefetch={false}>All spouse and visa details</Link></p>}
      <p><strong>Costs for two.</strong> Not calculated yet.</p>
      <p><Link href={`/scholarships/${item.slug}`} prefetch={false}>Full requirements and sources</Link></p>
    </details>
  </article>;
}
