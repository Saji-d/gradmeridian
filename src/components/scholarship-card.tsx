import Link from "next/link";
import { BookmarkButton } from "./scholarship-bookmarks";
import { FamilySummary } from "./family-details";
import { familyFor } from "@/lib/family";
import { destination, formatDate, humanize } from "@/lib/catalog";
import { applicationWindow, countdown, deadlinePassed, shortDeadline, windowLabels } from "@/lib/deadline";
import { daysBetween, dhakaDate } from "@/lib/format-date";
import { eligibilityLabel } from "@/lib/scholarship-text";
import type { Scholarship } from "@/lib/scholarship-schema";

const support = /stipend|living|allowance/i;

function Fact({ label, value, missing = "Not verified" }: { label: string; value: string | null | undefined; missing?: string }) {
  return <div><dt>{label}</dt><dd className={value ? undefined : "unknown"}>{value || missing}</dd></div>;
}

export function ScholarshipCard({ item, now, universities }: { item: Scholarship; now: Date; universities: string[] }) {
  const window = applicationWindow(item, now);
  const closed = deadlinePassed(item.cycle, now);
  const closes = item.cycle?.closes;
  const soon = !closed && closes ? daysBetween(dhakaDate(now), closes) <= 30 : false;
  const open = window === "Within recorded dates";
  const money = item.benefits.filter(({ label }) => support.test(label));
  const left = countdown(item.cycle, now);
  const spouse = familyFor(item.countryCode);

  return <article className="award">
    <div className="award-head">
      <div>
        <h3 className="award-title"><Link href={`/scholarships/${item.slug}`} prefetch={false}>{item.name}</Link></h3>
        <p className="award-where">{destination(item.countryCode)}, {universities.length ? universities.join(", ") : item.provider}</p>
      </div>
      <BookmarkButton slug={item.slug} name={item.name} />
    </div>
    <p className="award-status">
      <span className={`pill${soon ? " pill-soon" : open ? " pill-open" : ""}`}>{window === "Scheduled" && item.cycle?.opens ? `Opens ${formatDate(item.cycle.opens)}` : windowLabels[window] ?? window}</span>
      {shortDeadline(item.cycle) && <span>Deadline {shortDeadline(item.cycle)}</span>}
      {left && <strong>{left}</strong>}
    </p>
    <dl className="key-facts">
      <Fact label="Funding" value={item.fundingType && humanize(item.fundingType)} />
      <Fact label="Tuition covered" value={item.tuitionCoveragePct === null ? null : `${item.tuitionCoveragePct}%`} />
      <Fact label="Stipend or living support" value={money.length ? "Listed, see details" : null} missing="Not listed separately" />
      <Fact label="Bangladeshi applicants" value={item.bangladeshEligibility && eligibilityLabel(item.bangladeshEligibility)} />
      <Fact label="Application fee" value={item.applicationFee && "Documented, see details"} />
      <Fact label="Sources checked" value={`${formatDate(item.verifiedOn)}${item.status === "needs_review" ? ", needs review" : ""}`} />
    </dl>
    {spouse ? <FamilySummary record={spouse} /> : <p className="award-status"><span className="pill">Spouse visa not researched</span></p>}
    <details>
      <summary>Details<span className="sr-only"> for {item.name}</span></summary>
      <p>{item.summary}</p>
      {money.map(({ label, detail }) => <p key={label + detail}><strong>{label}.</strong> {detail}</p>)}
      {item.applicationFee && <p><strong>Application fee.</strong> {item.applicationFee}</p>}
      {item.cycle?.notes && <p><strong>Dates.</strong> {item.cycle.notes}</p>}
      {spouse && <p><strong>Spouse.</strong> {spouse.spouseVisa.summary} <Link href={`/family#${item.countryCode}`} prefetch={false}>All spouse and visa details</Link></p>}
      <p><strong>Costs for two.</strong> Not calculated yet.</p>
      <p><Link href={`/scholarships/${item.slug}`} prefetch={false}>Full requirements and sources</Link></p>
    </details>
  </article>;
}
