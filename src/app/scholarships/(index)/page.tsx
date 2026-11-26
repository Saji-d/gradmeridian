import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Heading, Row } from "@/components/editorial";
import { BookmarkButton } from "@/components/scholarship-bookmarks";
import { SnapshotNotice } from "@/components/snapshot-notice";
import { destination, humanize } from "@/lib/catalog";
import { applicationWindow, countdown, describeDeadline } from "@/lib/deadline";
import { redirect } from "next/navigation";
import { getScholarships } from "@/lib/scholarship-data";
import { filters, searchScholarships, sorts } from "@/lib/scholarship-search";

export const metadata = { title: "Scholarships" };

export default async function ScholarshipList({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  // A submitted filter form sends every field; keep shared links to the ones in use.
  const entries = Object.entries(raw);
  if (entries.some(([, value]) => value === "")) {
    const used = new URLSearchParams(entries.filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== ""));
    redirect(used.size ? `/scholarships?${used}` : "/scholarships");
  }
  const now = new Date();
  const params = new URLSearchParams();
  const query = typeof raw.q === "string" ? raw.q.trim().slice(0, 120) : "";
  const catalog = await getScholarships();
  if (query) params.set("q", query);
  const sort = typeof raw.sort === "string" && Object.hasOwn(sorts, raw.sort) ? raw.sort : "name";
  if (sort !== "name") params.set("sort", sort);
  const facets = filters.map(({ name, label, values, display = (value: string) => value }) => {
    const options = [...new Set(catalog.items.flatMap((item) => values(item, now))
      .filter((value): value is string => Boolean(value)))].sort((a, b) => display(a).localeCompare(display(b), "en", { numeric: true }));
    const selected = raw[name];
    if (typeof selected === "string" && (options.includes(selected) || name === "country" && /^[A-Z]{2}$/.test(selected))) {
      params.set(name, selected);
      if (!options.includes(selected)) options.push(selected);
    }
    return { name, label, display, options };
  });
  const filtered = params.size > 0;
  if (typeof raw.page === "string") params.set("page", raw.page);
  const { total, page, pages, items } = searchScholarships(catalog.items, params, now);
  function pageLink(number: number) {
    const next = new URLSearchParams(params);
    if (number === 1) next.delete("page");
    else next.set("page", String(number));
    return next.size ? `/scholarships?${next}` : "/scholarships";
  }

  const facet = ({ name, label, display, options }: typeof facets[number]) =>
    <label key={name}>{label}
      <select name={name} defaultValue={params.get(name) ?? ""}>
        <option value="">Any</option>
        {options.map((value) => <option key={value} value={value}>{display(value)}</option>)}
      </select>
    </label>;

  return <>
    <Heading title="Scholarships" description="Browse funding opportunities and check award terms, eligibility and official application sources." date={catalog.verifiedOn ?? undefined} />
    <SnapshotNotice />
    <form key={pageLink(1)} action="/scholarships" method="get" className="filters scholarship-filters" aria-label="Filter scholarships">
      <label>Search <input name="q" placeholder="Name, provider or field" defaultValue={query} maxLength={120} /></label>
      {facets.filter(({ name }) => name === "country" || name === "funding").map(facet)}
      <label>Sort by <select name="sort" defaultValue={sort}>
        {Object.entries(sorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <details className="more-filters" open={facets.some(({ name }) => name !== "country" && name !== "funding" && params.has(name)) || undefined}>
        <summary>More filters</summary>
        <div className="filters">{facets.filter(({ name, options }) => name !== "country" && name !== "funding" && options.length).map(facet)}</div>
        <p className="muted">Check the official sources for programme-specific requirements and dates.</p>
      </details>
      <Button type="submit"><Search size={16} aria-hidden="true" /> Search</Button>
    </form>
    <div className="section-heading results"><h2>{total} {total === 1 ? "scholarship" : "scholarships"}</h2>
      {filtered && <Link href="/scholarships">Clear filters</Link>}
    </div>
    {items.length ? <div className="listing">{items.map((item) => <Row nested key={item.slug} title={item.name}
      href={`/scholarships/${item.slug}`} meta={`${destination(item.countryCode)} / ${item.fundingType ? `${humanize(item.fundingType)} funding` : "Funding category unverified"}`}>
      <p>{item.summary}</p>
      <p className="muted">{applicationWindow(item, now)}
        {item.cycle?.closes && ` · ${describeDeadline(item.cycle)}`}
        {countdown(item.cycle, now) && ` · ${countdown(item.cycle, now)}`}
        {item.cycle?.notes && ` · ${item.cycle.notes}`}</p>
      <BookmarkButton slug={item.slug} name={item.name} />
    </Row>)}</div> : <p className="empty">{catalog.items.length
      ? "No scholarships match these filters. Try a different search or clear the filters."
      : "No scholarships are published in the catalogue yet."}</p>}
    {pages > 1 && <nav className="pagination" aria-label="Scholarship pages">
      {page > 1 && <Link href={pageLink(page - 1)} rel="prev">Previous page</Link>}
      <span>Page {page} of {pages}</span>
      {page < pages && <Link href={pageLink(page + 1)} rel="next">Next page</Link>}
    </nav>}
  </>;
}
