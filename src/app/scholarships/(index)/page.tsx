import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Heading, Row } from "@/components/editorial";
import { countries, destination, filterScholarships, humanize, scholarships } from "@/lib/catalog";

export const metadata = { title: "Scholarships" };

export default async function ScholarshipList({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.slice(0, 120) : "";
  const codes = [...new Set([
    ...countries.items.map((item) => item.code),
    ...scholarships.items.map((item) => item.countryCode),
  ])];
  codes.sort((a, b) => destination(a).localeCompare(destination(b)));
  const fundingTypes = [...new Set(scholarships.items.map((item) => item.fundingType))].sort();
  const country = typeof params.country === "string" && codes.includes(params.country) ? params.country : "";
  const funding = typeof params.funding === "string" && fundingTypes.includes(params.funding) ? params.funding : "";
  const items = filterScholarships(query, country, funding);

  return <>
    <Heading title="Scholarships" description="Browse funding opportunities and check the award terms, eligibility and application sources." date={scholarships.verifiedOn} />
    <form key={JSON.stringify([query, country, funding])} action="/scholarships" method="get" className="filters" aria-label="Filter scholarships">
      <label>Search <input name="q" placeholder="Name, provider or field" defaultValue={query} maxLength={120} /></label>
      <label>Destination <select name="country" defaultValue={country}>
        <option value="">All destinations</option>
        {codes.map((code) => <option key={code} value={code}>{destination(code)}</option>)}
      </select></label>
      <label>Funding <select name="funding" defaultValue={funding}>
        <option value="">All funding types</option>
        {fundingTypes.map((type) => <option key={type} value={type}>{humanize(type)}</option>)}
      </select></label>
      <Button type="submit"><Search size={16} aria-hidden="true" /> Search</Button>
    </form>
    <div className="section-heading results"><h2>{items.length} {items.length === 1 ? "scholarship" : "scholarships"}</h2>
      {(query || country || funding) && <Link href="/scholarships">Clear filters</Link>}
    </div>
    {items.length ? <div className="listing">{items.map((item) => <Row nested key={item.slug} title={item.name}
      href={`/scholarships/${item.slug}`} meta={`${destination(item.countryCode)} / ${humanize(item.fundingType)} funding`}>
      <p>{item.summary}</p>
    </Row>)}</div> : <p className="empty">No scholarships match these filters. Try a different search or clear the filters.</p>}
  </>;
}
