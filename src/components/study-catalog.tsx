import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "./loading";
import { CountryArt, PhotoCaption } from "./art";
import { Crumbs, Facts, Heading, Row, Sources } from "@/components/editorial";
import { countries, destination, humanize } from "@/lib/catalog";

import { getAcademics, getScholarships } from "@/lib/scholarship-data";
import { AcademicDiscovery } from "./academic-discovery";
import { SnapshotNotice } from "./snapshot-notice";
import { FamilySummary } from "./family-details";
import { family } from "@/lib/family";
import { BookmarkButton } from "./scholarship-bookmarks";
import type { DiscoveryQuery } from "@/lib/academic-discovery";
import { scholarshipRegion } from "@/lib/scholarship-text";
import { the2027, theWorldRanking } from "@/lib/the-world-rankings";

export const studyTitles = { countries: "Countries", universities: "Universities", programs: "Programs" };
type Section = keyof typeof studyTitles;

const descriptions = {
  countries: "Browse verified destination profiles and official student immigration guidance.",
  universities: "Explore institution profiles with links to postgraduate admissions and funding.",
  programs: "Find postgraduate degrees with details on teaching language, tuition and entry requirements.",
};
async function AcademicIndex({ kind, query }: { kind: "universities" | "programs"; query?: DiscoveryQuery }) {
  const catalogue = await getAcademics();
  return <>
    <SnapshotNotice />
    <Heading title={studyTitles[kind]} description={descriptions[kind]} date={catalogue.verifiedOn} />
    <AcademicDiscovery catalogue={catalogue} kind={kind} query={query} />
  </>;
}

export async function StudyCatalog({ section, slug, query }: { section: Section; slug?: string; query?: DiscoveryQuery }) {
  // Lists have no missing-page case, so they can stream behind a loading state. Details must not, to keep 404 status codes.
  if (!slug && section !== "countries") return <Suspense fallback={<Loading />}><AcademicIndex kind={section} query={query} /></Suspense>;
  const catalogue = await getAcademics();
  const academicCodes = [...new Set(catalogue.universities.map(({ countryCode }) => countryCode))];
  const extraCodes = academicCodes.filter((code) => !countries.items.some((country) => country.code === code));
  const countryItems = [...countries.items, ...extraCodes.map((code) => ({
    slug: code.toLowerCase(), code, name: destination(code), region: null, overview: null,
    officialEducationUrl: null, immigrationUrl: null, sources: [],
  }))];
  const { verifiedOn, items } = section === "countries"
    ? { verifiedOn: countries.verifiedOn, items: countryItems }
    : { verifiedOn: catalogue.verifiedOn, items: catalogue[section] };
  const awards = section === "countries" || slug ? (await getScholarships()).items : [];
  const destinationAwards = (code: string) => awards.filter((award) => award.countryCode === code);

  const additionalDestinations = [...new Set(awards.map(({ countryCode }) => countryCode))]
    .filter((code) => !countryItems.some((country) => country.code === code))
    .sort((a, b) => destination(a).localeCompare(destination(b)));

  if (!slug) return <>
    <SnapshotNotice />
    <Heading title={studyTitles[section]} description={descriptions[section]} date={verifiedOn} />
    <ul className="posters">{countryItems.map((item) => {
      const count = destinationAwards(item.code).length;
      const schools = catalogue.universities.filter(({ countryCode }) => countryCode === item.code).length;
      return <li key={item.slug}><Link href={`/countries/${item.slug}`} prefetch={false}>
        <CountryArt code={item.code} />
        <span className="poster-body">
          <span className="poster-region">{item.region ?? "Study destination"}</span>
          <strong>{item.name}</strong>
          <span className="poster-counts">{count} {count === 1 ? "scholarship" : "scholarships"} · {schools} {schools === 1 ? "university" : "universities"}</span>
        </span>
      </Link></li>;
    })}</ul>
    <p className="photo-caption"><Link href="/photo-credits" prefetch={false}>Photo credits</Link></p>
    {additionalDestinations.length > 0 && <section className="detail-section">
      <h2>More scholarship destinations</h2>
      <ul className="posters posters-small">{additionalDestinations.map((code) => <li key={code}>
        <Link href={`/scholarships?country=${code}`} prefetch={false}><CountryArt code={code} />
          <span className="poster-body"><span className="poster-region">{scholarshipRegion(code, countries.items)}</span>
            <strong>{destination(code)}</strong><span className="poster-counts">{destinationAwards(code).length} in the scholarship catalogue</span></span>
        </Link></li>)}</ul>
    </section>}
  </>;

  const item = items.find((entry) => entry.slug === slug);
  if (!item) notFound();
  const university = "universitySlug" in item
    ? catalogue.universities.find((entry) => entry.slug === item.universitySlug) : undefined;
  const country = "countryCode" in item ? countryItems.find((entry) => entry.code === item.countryCode) : undefined;

  const household = "region" in item ? family.items.find(({ code }) => code === item.code) : undefined;
  const worldRank = "rankings" in item ? theWorldRanking(item.slug) : undefined;
  const programmeAwards = "degree" in item ? item.scholarshipSlugs : undefined;
  const associated = "city" in item ? item.scholarshipSlugs : programmeAwards ?? university?.scholarshipSlugs ?? [];
  const linkedAwards = awards.filter((award) => associated.includes(award.slug));

  return <div className="detail catalogue-record">
    <SnapshotNotice />
    <Crumbs items={[[`/${section}`, studyTitles[section]]]} />
    <Heading title={item.name} date={"verifiedOn" in item ? item.verifiedOn : verifiedOn} />
    {section !== "countries" && <BookmarkButton kind={section} slug={item.slug} name={item.name} />}
    {"region" in item && <>
      <div className="country-banner"><CountryArt code={item.code} alt={item.name} /></div>
      <PhotoCaption code={item.code} />
      <div className="destination-brief">
        <div><p className="lede">{item.overview}</p>
          <p className="workspace-links">
            <Link href={`/scholarships?country=${item.code}`}>{destinationAwards(item.code).length} scholarships</Link>
            <Link href={`/programs?country=${item.code}`}>Explore programmes</Link>
          </p>
        </div>
        <section className="workspace-panel">
          <h2>Planning for two</h2>
          {household ? <>
            <FamilySummary record={household} compact />
            {household.workRights.status !== "yes" && <p>{household.workRights.summary}</p>}
            <Link className="standalone" href={`/family#${item.code}`}>Spouse and visa guidance</Link>
          </> : <p>Spouse rules are not yet reviewed for this destination.</p>}
          <Link className="standalone" href="/planner">Compare study budgets</Link>
        </section>
      </div>
      <Facts items={[["Region", item.region], ["Education", item.officialEducationUrl && <a key="education" href={item.officialEducationUrl}>Official education guidance</a>],
        ["Student immigration", item.immigrationUrl && <a key="immigration" href={item.immigrationUrl}>Official student visa guidance</a>]]} />
      <section className="detail-section">
        <h2>Scholarships in {item.name}</h2>
        {destinationAwards(item.code).length ? <div className="listing">{destinationAwards(item.code).map((award) =>
          <Row nested key={award.slug} title={award.name} href={`/scholarships/${award.slug}`}
            meta={`${humanize(award.providerType)} / ${award.fundingType ? `${humanize(award.fundingType)} funding` : "Funding category unverified"}`}>
            <p>{award.summary}</p>
          </Row>)}</div> : <p className="empty">No reviewed scholarships for this destination yet.</p>}
      </section>
      <section className="detail-section">
        <h2>Universities and programmes</h2>
        <p><Link href={`/universities?country=${item.code}`}>Browse universities</Link> · <Link href={`/programs?country=${item.code}`}>Browse programmes</Link></p>
        {catalogue.universities.some(({ countryCode }) => countryCode === item.code) ? <ul>
          {catalogue.universities.filter(({ countryCode }) => countryCode === item.code).map((university) => <li key={university.slug}>
            <Link href={`/universities/${university.slug}`}>{university.name}</Link>
            {catalogue.programs.filter(({ universitySlug }) => universitySlug === university.slug).map((program) =>
              <div key={program.slug}><Link href={`/programs/${program.slug}`}>{program.name}, {university.name}</Link></div>)}
          </li>)}
        </ul> : <p>No university profiles are available for this destination yet.</p>}
      </section>
      <p className="linked-action"><Link href={`/scholarships?country=${item.code}`}>Explore scholarships for this destination</Link></p>
    </>}
    {"city" in item && <Facts items={[
      ["Location", country ? <Link key="country" href={`/countries/${country.slug}`}>{[item.city, country.name].filter(Boolean).join(", ")}</Link> : `${[item.city, destination(item.countryCode)].filter(Boolean).join(", ")}`],
      ["Official site", <a key="site" href={item.website}>University website</a>],
      ["Admissions", item.admissionsUrl && <a key="admissions" href={item.admissionsUrl}>Admissions guidance</a>],
      ["Funding", item.fundingUrl && <a key="funding" href={item.fundingUrl}>Funding guidance</a>],
      ["Research Organization Registry", item.rorId && <a key="ror" href={item.rorId}>ROR record</a>],

    ]} />}
    {"degree" in item && <Facts items={[
      ["University", university && <Link key="university" href={`/universities/${university.slug}`}>{university.name}</Link>],
      ["Degree", item.degree], ["Discipline", item.discipline],
      ["Duration", item.durationMonths === null ? null : `${item.durationMonths} months`], ["Credits (institution’s scale)", item.credits],
      ["Teaching language", item.language], ["English requirements", item.englishRequirement],
      ["Tuition", item.tuitionNote], ["Deadline", item.deadlineNote],
      ["Academic requirements", item.academicRequirement], ["Application fee", item.applicationFeeNote],
      ["Application documents", item.documentsNote], ["Research opportunities", item.researchNote],
      ["Application", item.applicationUrl && <a key="apply" href={item.applicationUrl}>Official application route</a>],
      ["Program page", <a key="program" href={item.url}>Official program page</a>],
    ]} />}
    {"rankings" in item && <>
      <details className="detail-section checkpoint-disclosure">
        <summary>Rankings and research profiles</summary>
        {worldRank && <p>
          <strong>{worldRank.position} worldwide</strong> · <a href={the2027.fullList}>{the2027.credit}</a>
          <br /><a href={worldRank.source}>Publisher’s source table</a> · Reviewed {the2027.verifiedOn}
        </p>}
        {item.rankings.length ? <ul>{item.rankings.map((ranking) =>
          <li key={ranking.url}><a href={ranking.url}>{ranking.provider} · {ranking.edition}</a>
            {ranking.year && ` · ${ranking.year}`}{ranking.category && ` · ${ranking.category}`}
            <p>{ranking.basis} <a href={ranking.licenseUrl}>Reuse terms</a> · Reviewed {ranking.verifiedOn}</p>
          </li>)}</ul> : !worldRank && <p>No reviewed ranking profiles are listed.</p>}
      </details>
      <section className="detail-section">
        <h2>Master’s programmes</h2>
        <div className="listing">{catalogue.programs.filter((program) => program.universitySlug === item.slug).map((program) =>
          <Row nested key={program.slug} href={`/programs/${program.slug}`} title={program.name} meta={program.discipline} />)}</div>
        {!catalogue.programs.some((program) => program.universitySlug === item.slug) && <p>No programmes are listed for this university.</p>}
      </section>
    </>}
    {section !== "countries" && <section className="detail-section">
      <h2>{programmeAwards ? "Programme scholarships" : "University scholarships"}</h2>
      {"universitySlug" in item && linkedAwards.length > 0 && <p>{programmeAwards
        ? "Check the award page for the applicable cycle and applicant requirements."
        : "These awards are linked to the university. Check the award page for eligible programmes."}</p>}
      {linkedAwards.length ? <ul>{linkedAwards.map((award) =>
        <li key={award.slug}><Link href={`/scholarships/${award.slug}`}>{award.name}</Link></li>)}</ul>
        : <p>No linked awards in the catalogue.</p>}
      {"universitySlug" in item && university?.fundingUrl && <p><a href={university.fundingUrl}>Official university funding guidance</a></p>}
    </section>}
    {item.sources.length > 0 && <details className="detail-section checkpoint-disclosure">
      <summary>Sources &amp; Verification</summary>
      <Sources items={item.sources} />
    </details>}
  </div>;
}
