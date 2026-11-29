import { IntakePreparation } from "@/components/intake-preparation";
import { preparationBySlug } from "@/lib/intake-preparation";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crumbs, Facts, Heading, Sources, TextList } from "@/components/editorial";
import { countries, destination, formatDate, humanize } from "@/lib/catalog";

import { BookmarkButton } from "@/components/scholarship-bookmarks";
import { getAcademics, getScholarships } from "@/lib/scholarship-data";
import { SnapshotNotice } from "@/components/snapshot-notice";
import { FamilyDetails, FamilyRestrictions, FamilySummary } from "@/components/family-details";
import { familyFor } from "@/lib/family";
import { buttonVariants } from "@/components/ui/button";
import { applicationWindow, countdown, describeDeadline, windowLabels } from "@/lib/deadline";
import { fundingForDisplay, tuitionText } from "@/lib/scholarship-funding";
import { ScholarshipFundingDetails, ScholarshipFundingSummary } from "@/components/scholarship-funding";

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
  const spouse = familyFor(item.countryCode);
  const funding = fundingForDisplay(item.slug, item.officialUrl, item.tuitionCoveragePct, item.verifiedOn);
  const linkedUniversityNames = Object.fromEntries(linkedUniversities.map(({ slug, name }) => [slug, name]));

  const preparation = preparationBySlug.get(slug);
  const sections = [...(preparation ? [["intake-preparation", "2028 preparation"]] : []), ["funding", "Funding"], ["eligibility", "Eligibility"], ["application", "Application and documents"],
    ["family", "Spouse, visa and costs"], ["gaps", "Verification gaps"], ["verification", "Sources & Verification"]];

  return <div className="award-dossier checkpoint"><div className="dossier-header">
    <SnapshotNotice />
    <Crumbs items={[["/scholarships", "Scholarships"], [`/scholarships?country=${item.countryCode}`, destination(item.countryCode)]]} />
    <Heading title={item.name} description={item.summary} />
    <div className="bookmark-controls">
      <BookmarkButton slug={item.slug} name={item.name} />
      <Link href="/compare">Compare saved scholarships</Link>
    </div>
  </div>
  <aside className="dossier-rail" aria-label="Award summary">
    <div className="dossier-deadline">
      <div>
        <p><strong>{windowLabels[applicationWindow(item, now)] ?? applicationWindow(item, now)}</strong></p>
        {item.cycle && <p className="muted">Catalogue cycle: {item.cycle.label}</p>}
        <p>{describeDeadline(item.cycle) ?? "No deadline recorded"}</p>
        {countdown(item.cycle, now) && <p className="muted">{countdown(item.cycle, now)}</p>}
        <p><a className={buttonVariants()} href={item.applicationUrl ?? item.officialUrl}>
          {item.applicationUrl ? "Apply on the official site" : "Read the official page"}</a></p>
      </div>
      <div className="dossier-household">
        <h2>Planning for two</h2>
        {spouse ? <FamilySummary record={spouse} compact /> : <p>Spouse visa rules have yet to be researched.</p>}
        <p>Living costs for two and a budget in taka are unverified.</p>
      </div>
    </div>
    <nav className="dossier-index" aria-label="On this page">{sections.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}</nav>
  </aside>
  <div className="detail dossier-body">
    <Facts items={[
      ["Destination", country ? <Link href={`/countries/${country.slug}`}>{country.name}</Link> : destination(item.countryCode)], ["Provider", item.provider],
      ["Provider type", humanize(item.providerType)], ["Status", humanize(item.status)],
      ["Degree levels", item.degreeLevels.map(humanize).join(", ")],
      ["Fields", item.fields.join(", ") || null],
      ["Funding", item.fundingType && humanize(item.fundingType)],
      ["Tuition coverage", tuitionText(funding)],
    ]} />
    {preparation && <IntakePreparation preparation={preparation} item={item} />}
    <section className="detail-section" id="funding"><h2>Funding and benefits</h2>
      {preparation && <p className="muted">{item.cycle ? `Catalogue reference cycle: ${item.cycle.label}. ` : "Catalogue reference without a dated cycle. "}Check each funding source for its scope.</p>}
      <TextList items={item.benefits.map(({ label, detail }) => `${label} — ${detail}`)} />
      <ScholarshipFundingSummary record={funding} />
      <details className="funding-disclosure">
        <summary>Funding and application fee evidence</summary>
        <ScholarshipFundingDetails record={funding} universityNames={linkedUniversityNames} />
      </details>
    </section>
    <section className="detail-section" id="eligibility"><h2>Eligibility</h2>
      {preparation && <p className="muted">{item.cycle ? `Catalogue reference cycle: ${item.cycle.label}.` : "Catalogue reference without a dated cycle."} Recheck the requirements for your intake.</p>}
      <Facts items={[["Bangladesh eligibility", item.bangladeshEligibility && humanize(item.bangladeshEligibility)], ["Language requirements", item.english]]} />
      <TextList items={item.eligibility.map(({ label, detail, mandatory }) => `${label}${mandatory ? " (required)" : ""} — ${detail}`)} />
    </section>
    <section className="detail-section" id="application"><h2>Application</h2>
      <Facts items={[
        ["Cycle", item.cycle?.label],
        ["Application window", windowLabels[applicationWindow(item, now)] ?? applicationWindow(item, now)],
        ["Opens", item.cycle?.opens ? formatDate(item.cycle.opens) : null],
        ["Deadline", describeDeadline(item.cycle)],
        ["Time remaining", countdown(item.cycle, now) ?? "Not applicable"],
      ]} />
      {item.applicationProcedure && <p>{item.applicationProcedure}</p>}
      {item.cycle?.notes && <p>{item.cycle.notes}</p>}
      <p><a href={item.officialUrl}>Official award information</a></p>
      <p>{item.applicationUrl ? <a href={item.applicationUrl}>Official application page</a> : "Application link not verified."}</p>
      <h3>Required documents</h3>
      {preparation && <p className="muted">{item.cycle ? `Catalogue reference cycle: ${item.cycle.label}.` : "Catalogue reference without a dated cycle."} Use the next call’s checklist when published.</p>}
      <TextList items={item.documents} />
    </section>
    <section className="detail-section" id="family"><h2>Spouse, visa and costs</h2>
      <p>This is about immigration in {destination(item.countryCode)}, not what this award pays. Funding for you does not mean
        funding or a visa for a spouse.</p>
      {spouse ? <><FamilySummary record={spouse} /><FamilyRestrictions record={spouse} heading="h3" /><FamilyDetails record={spouse} heading="h3" /></>
        : <p>Spouse and visa rules for this destination have not been researched yet.</p>}
      <p>Living costs for two and a budget in taka are not calculated yet.</p>
      {country?.immigrationUrl && <p><a href={country.immigrationUrl}>Official student immigration guidance</a></p>}
    </section>
    <section className="detail-section" id="gaps"><h2>Verification gaps</h2>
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
    <details className="detail-section checkpoint-disclosure" id="verification">
      <summary>Sources &amp; Verification</summary>
      <Facts items={[["Latest recorded review", formatDate(item.verifiedOn)], ["Status", humanize(item.status)]]} />
      <Sources items={item.sources} />
    </details>
  </div>
  </div>;
}
