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
import { familyFor, spouseLabels, tone, workLabels } from "@/lib/family";
import { CountryArt } from "@/components/art";
import { DossierTabs } from "@/components/dossier-tabs";
import { eligibilityLabel } from "@/lib/scholarship-text";
import { buttonVariants } from "@/components/ui/button";
import { applicationWindow, countdown, describeDeadline, windowLabels } from "@/lib/deadline";
import { fundingForDisplay, stipendText, tuitionText } from "@/lib/scholarship-funding";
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
  const tabs = [["funding", "Funding"], ["eligibility", "Eligibility"], ["application", "Application"],
    ["family", "Spouse & visa"], ...(preparation ? [["intake-preparation", "2028 prep"]] : []), ["verification", "Verification"]] as [string, string][];
  const window = applicationWindow(item, now);
  const restriction = spouse?.upcomingRestriction;
  const coverage = item.tuitionCoveragePct;

  return <div className="award-dossier checkpoint">
  <header className="dossier-header">
    <SnapshotNotice />
    <Crumbs items={[["/scholarships", "Scholarships"], [`/scholarships?country=${item.countryCode}`, destination(item.countryCode)]]} />
    <div className="dossier-art"><CountryArt code={item.countryCode} /></div>
    <Heading title={item.name} />
    <p className="dossier-provider">{destination(item.countryCode)} · {item.provider}</p>
    <div className="bookmark-controls">
      <a className={buttonVariants()} href={item.applicationUrl ?? item.officialUrl}>
        {item.applicationUrl ? "Apply on the official site" : "Read the official page"}</a>
      <BookmarkButton slug={item.slug} name={item.name} />
      <Link href="/compare">Compare saved scholarships</Link>
    </div>
  </header>
  <aside className="dossier-overview" aria-label="Award summary">
    <div className="overview-tile tile-deadline">
      <h2>{windowLabels[window] ?? window}</h2>
      {countdown(item.cycle, now) && <strong>{countdown(item.cycle, now)}</strong>}
      <p>{describeDeadline(item.cycle) ?? "No deadline recorded"}</p>
      {item.cycle && <p className="muted">Catalogue cycle: {item.cycle.label}</p>}
    </div>
    <div className="overview-tile">
      <h2>Money</h2>
      <strong>{item.fundingType ? humanize(item.fundingType) : "Not verified"}</strong>
      {typeof coverage === "number" && <progress value={coverage} max={100} aria-label="Tuition covered">{coverage}%</progress>}
      <p>{tuitionText(funding) ?? "Tuition coverage not verified"}</p>
      <p>{stipendText(funding) ?? "Stipend not verified"}</p>
    </div>
    <div className="overview-tile">
      <h2>You</h2>
      <strong>{item.bangladeshEligibility ? eligibilityLabel(item.bangladeshEligibility) : "Not verified"}</strong>
      <p>for Bangladeshi applicants</p>
      <p><a className="standalone" href="#eligibility">See requirements</a></p>
    </div>
    <div className="overview-tile tile-household">
      <h2>Planning for two</h2>
      {spouse ? <p className="award-status"><span className={`pill${tone(spouse.spouseVisa.status)}`}>{spouseLabels[spouse.spouseVisa.status]}</span>
        <span className={`pill${tone(spouse.workRights.status)}`}>{workLabels[spouse.workRights.status]}</span></p>
        : <p>Spouse visa rules have yet to be researched.</p>}
      {restriction && <p className="award-restriction">{restriction.status === "passed-not-in-force" ? "Rule change passed, not in force." : "Rule change proposed."}{" "}
        <a href="#family">Read it</a></p>}
      <p className="muted">Living costs for two and a budget in taka are unverified.</p>
    </div>
  </aside>
  <DossierTabs tabs={tabs}>
  <div className="detail dossier-body">
    <div data-tab="funding">
    <section className="detail-section" id="funding"><h2>Funding and benefits</h2>
      {preparation && <p className="muted">{item.cycle ? `Catalogue reference cycle: ${item.cycle.label}. ` : "Catalogue reference without a dated cycle. "}Check each funding source for its scope.</p>}
      <ScholarshipFundingSummary record={funding} />
      <TextList items={item.benefits.map(({ label, detail }) => `${label} — ${detail}`)} />
      <details className="funding-disclosure">
        <summary>Funding and application fee evidence</summary>
        <ScholarshipFundingDetails record={funding} universityNames={linkedUniversityNames} />
      </details>
    </section>
    </div>
    <div data-tab="eligibility">
    <section className="detail-section" id="eligibility"><h2>Eligibility</h2>
      {preparation && <p className="muted">{item.cycle ? `Catalogue reference cycle: ${item.cycle.label}.` : "Catalogue reference without a dated cycle."} Recheck the requirements for your intake.</p>}
      <Facts items={[["Bangladesh eligibility", item.bangladeshEligibility && humanize(item.bangladeshEligibility)], ["Language requirements", item.english]]} />
      <TextList items={item.eligibility.map(({ label, detail, mandatory }) => `${label}${mandatory ? " (required)" : ""} — ${detail}`)} />
    </section>
    <Facts items={[
      ["Destination", country ? <Link href={`/countries/${country.slug}`}>{country.name}</Link> : destination(item.countryCode)], ["Provider", item.provider],
      ["Provider type", humanize(item.providerType)], ["Degree levels", item.degreeLevels.map(humanize).join(", ")],
      ["Fields", item.fields.join(", ") || null],
    ]} />
    <p className="dossier-summary">{item.summary}</p>
    {linkedUniversities.length > 0 && <section className="detail-section">
      <h2>Linked universities</h2>
      <ul>{linkedUniversities.map((entry) => <li key={entry.slug}><Link href={`/universities/${entry.slug}`}>{entry.name}</Link></li>)}</ul>
    </section>}
    {(relatedUniversities.length > 0 || relatedPrograms.length > 0) && <details className="detail-section checkpoint-disclosure">
      <summary>Study in this destination</summary>
      <p>These catalogue entries are in the same destination. Check the award sources for participating institutions and programmes.</p>
      <ul>{relatedUniversities.map((entry) => <li key={entry.slug}><Link href={`/universities/${entry.slug}`}>{entry.name}</Link></li>)}
        {relatedPrograms.map((entry) => <li key={entry.slug}><Link href={`/programs/${entry.slug}`}>
          {entry.name}, {relatedUniversities.find(({ slug }) => slug === entry.universitySlug)?.name}</Link></li>)}</ul>
    </details>}
    </div>
    <div data-tab="application">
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
    </div>
    <div data-tab="family">
    <section className="detail-section" id="family"><h2>Spouse, visa and costs</h2>
      <p>This is about immigration in {destination(item.countryCode)}, not what this award pays. Funding for you does not mean
        funding or a visa for a spouse.</p>
      {spouse ? <><FamilySummary record={spouse} /><FamilyRestrictions record={spouse} heading="h3" /><FamilyDetails record={spouse} heading="h3" /></>
        : <p>Spouse and visa rules for this destination have not been researched yet.</p>}
      <p>Living costs for two and a budget in taka are not calculated yet.</p>
      {country?.immigrationUrl && <p><a href={country.immigrationUrl}>Official student immigration guidance</a></p>}
    </section>
    </div>
    {preparation && <div data-tab="intake-preparation"><IntakePreparation preparation={preparation} item={item} /></div>}
    <div data-tab="verification">
    <section className="detail-section" id="gaps"><h2>Verification gaps</h2>
      {item.missing.length ? <TextList items={item.missing} /> : <p>The catalogue records no additional verification gaps.</p>}
    </section>
    <details className="detail-section checkpoint-disclosure" id="verification">
      <summary>Sources &amp; Verification</summary>
      <Facts items={[["Latest recorded review", formatDate(item.verifiedOn)], ["Status", humanize(item.status)]]} />
      <Sources items={item.sources} />
    </details>
    </div>
  </div>
  </DossierTabs>
  </div>;
}
