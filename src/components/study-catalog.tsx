import Link from "next/link";
import { notFound } from "next/navigation";
import { Facts, Heading, Row, Sources } from "@/components/editorial";
import { countries, destination, programs, universities } from "@/lib/catalog";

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

export function StudyCatalog({ section, slug }: { section: Section; slug?: string }) {
  const { verifiedOn, items } = collections[section];

  if (!slug) return <>
    <Heading title={studyTitles[section]} description={descriptions[section]} date={verifiedOn} />
    {items.length ? <div className="listing">{items.map((item) => {
      const meta = "region" in item ? item.region
        : "city" in item ? `${item.city}, ${destination(item.countryCode)}`
        : `${item.degree} / ${universities.items.find((university) => university.slug === item.universitySlug)?.name ?? "Institution unverified"}`;
      return <Row key={item.slug} title={item.name} href={`/${section}/${item.slug}`} meta={meta}>
        {"overview" in item && <p>{item.overview}</p>}
      </Row>;
    })}</div> : <p className="empty">No verified records are available yet.</p>}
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
