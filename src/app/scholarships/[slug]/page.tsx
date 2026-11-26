import Link from "next/link";
import { notFound } from "next/navigation";
import { Facts, Heading, Sources, TextList } from "@/components/editorial";
import { countries, destination, formatDate, humanize } from "@/lib/catalog";

import { BookmarkButton } from "@/components/scholarship-bookmarks";
import { getAcademics, getScholarships } from "@/lib/scholarship-data";
import { SnapshotNotice } from "@/components/snapshot-notice";
import { applicationWindow, countdown, describeDeadline } from "@/lib/deadline";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const [{ slug }, scholarships] = await Promise.all([params, getScholarships()]);
  return { title: scholarships.items.find((item) => item.slug === slug)?.name ?? "Scholarship not found" };
}

export default async function ScholarshipDetail({ params }: Props) {
  const [{ slug }, scholarships] = await Promise.all([params, getScholarships()]);
  const item = scholarships.items.find((entry) => entry.slug === slug);
  if (!item) notFound();

  const country = countries.items.find(({ code }) => code === item.countryCode);
  const { universities, programs } = await getAcademics();
  const linkedUniversities = universities.filter((entry) => entry.scholarshipSlugs.includes(slug));
  const relatedUniversities = universities.filter(({ countryCode }) => countryCode === item.countryCode);
  const relatedPrograms = programs.filter(({ universitySlug }) => relatedUniversities.some(({ slug }) => slug === universitySlug));

  const now = new Date();

  return <div className="detail">
    <SnapshotNotice />
    <Link className="back" href="/scholarships">← Scholarships</Link>
    <Heading title={item.name} description={item.summary} date={item.verifiedOn} />
    <div className="bookmark-controls">
      <BookmarkButton slug={item.slug} name={item.name} />
      <Link href="/compare">Compare saved scholarships</Link>
    </div>
    <Facts items={[
      ["Destination", country ? <Link href={`/countries/${country.slug}`}>{country.name}</Link> : destination(item.countryCode)], ["Provider", item.provider],
      ["Provider type", humanize(item.providerType)], ["Status", humanize(item.status)],
      ["Degree levels", item.degreeLevels.map(humanize).join(", ")],
      ["Fields", item.fields.join(", ") || null],
      ["Funding", item.fundingType && humanize(item.fundingType)],
      ["Tuition coverage", item.tuitionCoveragePct === null ? null : `${item.tuitionCoveragePct}%`],
    ]} />
    <section className="detail-section"><h2>Funding and benefits</h2>
      <TextList items={item.benefits.map(({ label, detail }) => `${label} — ${detail}`)} />
    </section>
    <section className="detail-section"><h2>Eligibility</h2>
      <Facts items={[["Bangladesh eligibility", item.bangladeshEligibility && humanize(item.bangladeshEligibility)], ["Language requirements", item.english]]} />
      <TextList items={item.eligibility.map(({ label, detail, mandatory }) => `${label}${mandatory ? " (required)" : ""} — ${detail}`)} />
    </section>
    <section className="detail-section"><h2>Application</h2>
      <Facts items={[
        ["Cycle", item.cycle?.label],
        ["Application fee", item.applicationFee],
        ["Application window", applicationWindow(item, now)],
        ["Opens", item.cycle?.opens ? formatDate(item.cycle.opens) : null],
        ["Deadline", describeDeadline(item.cycle)],
        ["Time remaining", countdown(item.cycle, now) ?? "Not applicable"],
      ]} />
      {item.applicationProcedure && <p>{item.applicationProcedure}</p>}
      {item.cycle?.notes && <p>{item.cycle.notes}</p>}
      <p><a href={item.officialUrl}>Official award information</a></p>
      <p>{item.applicationUrl ? <a href={item.applicationUrl}>Official application page</a> : "Application link not verified."}</p>
      <h3>Required documents</h3><TextList items={item.documents} />
    </section>
    <section className="detail-section"><h2>Verification gaps</h2>
      {item.missing.length ? <TextList items={item.missing} /> : <p>The catalogue records no additional verification gaps.</p>}
    </section>
    {linkedUniversities.length > 0 && <section className="detail-section">
      <h2>Linked universities</h2>
      <ul>{linkedUniversities.map((entry) => <li key={entry.slug}><Link href={`/universities/${entry.slug}`}>{entry.name}</Link></li>)}</ul>
    </section>}
    {(relatedUniversities.length > 0 || relatedPrograms.length > 0) && <section className="detail-section">
      <h2>Study in this destination</h2>
      <p>These catalogue entries are in the same destination. Check the award sources for participating institutions and programmes.</p>
      <ul>{relatedUniversities.map((entry) => <li key={entry.slug}><Link href={`/universities/${entry.slug}`}>{entry.name}</Link></li>)}
        {relatedPrograms.map((entry) => <li key={entry.slug}><Link href={`/programs/${entry.slug}`}>
          {entry.name}, {relatedUniversities.find(({ slug }) => slug === entry.universitySlug)?.name}</Link></li>)}</ul>
    </section>}
    <section className="detail-section">
      <h2>Verification</h2>
      <Facts items={[["Latest recorded review", formatDate(item.verifiedOn)], ["Status", humanize(item.status)]]} />
    </section>
    <Sources items={item.sources} />
  </div>;
}
