import Link from "next/link";
import { notFound } from "next/navigation";
import { Facts, Heading, Row, Sources } from "@/components/editorial";
import { countries, destination, humanize, programs, universities } from "@/lib/catalog";

import { getScholarships } from "@/lib/scholarship-data";
import { scholarshipRegion } from "@/lib/scholarship-text";

export const studyTitles = { countries: "Countries", universities: "Universities", programs: "Programs" };
type Section = keyof typeof studyTitles;

const descriptions = {
  countries: "Browse verified destination profiles and official student immigration guidance.",
  universities: "Explore institution profiles with links to postgraduate admissions and funding.",
  programs: "Find postgraduate degrees with details on teaching language, tuition and entry requirements.",
};
const collections = { countries, universities, programs };

export function studyTitle(section: Section, slug?: string) {
  return slug ? collections[section].items.find((item) => item.slug === slug)?.name : studyTitles[section];
}

export async function StudyCatalog({ section, slug }: { section: Section; slug?: string }) {
  const { verifiedOn, items } = collections[section];
  const awards = section === "countries" ? (await getScholarships()).items : [];
  const destinationAwards = (code: string) => awards.filter((award) => award.countryCode === code);

  const additionalDestinations = [...new Set(awards.map(({ countryCode }) => countryCode))]
    .filter((code) => !countries.items.some((country) => country.code === code))
    .sort((a, b) => destination(a).localeCompare(destination(b)));

  if (!slug) return <>
    <Heading title={studyTitles[section]} description={descriptions[section]} date={verifiedOn} />
    {items.length ? <div className="listing">{items.map((item) => {
      const meta = "region" in item ? item.region
        : "city" in item ? `${item.city}, ${destination(item.countryCode)}`
        : `${item.degree} / ${universities.items.find((university) => university.slug === item.universitySlug)?.name ?? "Institution unverified"}`;
      return <Row key={item.slug} title={item.name} href={`/${section}/${item.slug}`} meta={meta}>
        {"overview" in item && <><p>{item.overview}</p>
          <p>{destinationAwards(item.code).length} scholarships in the catalogue</p></>}
      </Row>;
    })}</div> : <p className="empty">No verified records are available yet.</p>}
    {additionalDestinations.length > 0 && <section className="detail-section">
      <h2>More scholarship destinations</h2>
      <div className="listing">{additionalDestinations.map((code) => <Row nested key={code}
        title={destination(code)} href={`/scholarships?country=${code}`} meta={scholarshipRegion(code, countries.items)}>
        <p>{destinationAwards(code).length} in the scholarship catalogue</p>
      </Row>)}</div>
    </section>}
  </>;

  const item = items.find((entry) => entry.slug === slug);
  if (!item) notFound();
  const university = "universitySlug" in item
    ? universities.items.find((entry) => entry.slug === item.universitySlug) : undefined;
  const country = "countryCode" in item ? countries.items.find((entry) => entry.code === item.countryCode) : undefined;

  return <div className="detail">
    <Link className="back" href={`/${section}`}>← {studyTitles[section]}</Link>
    <Heading title={item.name} date={verifiedOn} />
    {"region" in item && <>
      <p className="lede">{item.overview}</p>
      <Facts items={[["Region", item.region], ["Education", <a key="education" href={item.officialEducationUrl}>Official education guidance</a>],
        ["Student immigration", <a key="immigration" href={item.immigrationUrl}>Official student visa guidance</a>]]} />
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
        {universities.items.some(({ countryCode }) => countryCode === item.code) ? <ul>
          {universities.items.filter(({ countryCode }) => countryCode === item.code).map((university) => <li key={university.slug}>
            <Link href={`/universities/${university.slug}`}>{university.name}</Link>
            {programs.items.filter(({ universitySlug }) => universitySlug === university.slug).map((program) =>
              <div key={program.slug}><Link href={`/programs/${program.slug}`}>{program.name}</Link></div>)}
          </li>)}
        </ul> : <p>No university profiles are available for this destination yet.</p>}
      </section>
      <p className="linked-action"><Link href={`/scholarships?country=${item.code}`}>Explore scholarships for this destination</Link></p>
    </>}
    {"city" in item && <Facts items={[
      ["Location", country ? <Link key="country" href={`/countries/${country.slug}`}>{item.city}, {country.name}</Link> : `${item.city}, ${destination(item.countryCode)}`],
      ["Official site", <a key="site" href={item.website}>University website</a>],
      ["Admissions", <a key="admissions" href={item.admissionsUrl}>Admissions guidance</a>],
      ["Funding", <a key="funding" href={item.fundingUrl}>Funding guidance</a>],
      ["Research Organization Registry", <a key="ror" href={item.rorId}>ROR record</a>],
      ["Rankings", "No verified rankings in the catalogue"],
    ]} />}
    {"degree" in item && <Facts items={[
      ["University", university && <Link key="university" href={`/universities/${university.slug}`}>{university.name}</Link>],
      ["Degree", item.degree], ["Discipline", item.discipline],
      ["Duration", item.durationMonths === null ? null : `${item.durationMonths} months`], ["Credits", item.credits],
      ["Teaching language", item.language], ["English requirements", item.englishRequirement],
      ["Tuition", item.tuitionNote], ["Deadline", item.deadlineNote],
      ["Program page", <a key="program" href={item.url}>Official program page</a>],
    ]} />}
    <Sources items={item.sources} />
  </div>;
}
