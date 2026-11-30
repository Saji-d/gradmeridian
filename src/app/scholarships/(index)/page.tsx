import { IntakeTimeline } from "@/components/intake-preparation";
import { loadOwner } from "@/features/owner/session";
import { ProfileStorage } from "@/features/profile/storage";
import { ExplorerFilters } from "@/components/explorer-filters";
import { CatalogueCheck } from "@/features/profile/catalogue-check";
import Link from "next/link";
import { ArrowRight, CalendarClock, Check, Globe2, HeartHandshake, Hourglass, LayoutGrid, Rows3, Ticket, Trophy, X } from "lucide-react";
import { Heading } from "@/components/editorial";
import { ScholarshipCard } from "@/components/scholarship-card";
import { SnapshotNotice } from "@/components/snapshot-notice";
import { deadlineMonth, monthName } from "@/lib/deadline";
import { dhakaDate } from "@/lib/format-date";
import { redirect } from "next/navigation";
import { getAcademics, getScholarships } from "@/lib/scholarship-data";
import { filters, searchScholarships, sorts } from "@/lib/scholarship-search";

export const metadata = { title: "Scholarships" };

const collectionLooks: Record<string, [typeof Check, string]> = {
  funding: [Trophy, "amber"], window: [Hourglass, "blue"], bangladesh: [Globe2, "teal"], noappfee: [Ticket, "green"],
};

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
  const [catalog, owner] = await Promise.all([getScholarships(), loadOwner()]);
  if (query) params.set("q", query);
  const sort = typeof raw.sort === "string" && Object.hasOwn(sorts, raw.sort) ? raw.sort : "name";
  if (sort !== "name") params.set("sort", sort);
  const facets = filters.map(({ name, label, values, display = (value: string) => value }) => {
    const options = [...new Set(catalog.items.flatMap((item) => values(item, now))
      .filter((value): value is string => Boolean(value)))].sort((a, b) => display(a).localeCompare(display(b), "en", { numeric: true }));
    const selected = raw[name];
    if (typeof selected === "string" && (options.includes(selected) || name === "country" && /^[A-Z]{2}$/.test(selected)
      // A shared month link must keep filtering after its last deadline passes.
      || name === "month" && /^\d{4}-(0[1-9]|1[0-2])$/.test(selected))) {
      params.set(name, selected);
      if (!options.includes(selected)) options.push(selected);
    }
    return { name, label, display, options };
  });
  const view = raw.view === "list" ? "list" : "cards";
  if (view === "list") params.set("view", view);
  if (typeof raw.page === "string") params.set("page", raw.page);
  const { total, page, pages, items } = searchScholarships(catalog.items, params, now);
  function pageLink(number: number) {
    const next = new URLSearchParams(params);
    if (number === 1) next.delete("page");
    else next.set("page", String(number));
    return next.size ? `/scholarships?${next}` : "/scholarships";
  }

  const { universities } = await getAcademics();
  // A link that keeps the other filters, sets or clears one, and returns to the first page.
  function withFilter(name: string, value: string | null) {
    const next = new URLSearchParams(params);
    next.delete("page");
    if (value === null) next.delete(name);
    else next.set(name, value);
    return next.size ? `/scholarships?${next}` : "/scholarships";
  }
  const quick = [
    ["funding", "full", "Fully funded"],
    ["window", "Upcoming deadline", "Deadline ahead"],
    ["bangladesh", "eligible", "Open to Bangladeshis"],
    ["tuition", "100", "All tuition covered"],
    ["coverage", "full", "Verified full tuition"],
    ["noappfee", "none", "No application fee"],
  ].filter(([name, value]) => facets.find((entry) => entry.name === name)?.options.includes(value));
  const active = facets.flatMap(({ name, label, display }) => {
    const value = params.get(name);
    return value ? [{ name, text: `${label}: ${display(value)}` }] : [];
  });
  if (query) active.unshift({ name: "q", text: `Search: ${query}` });
  if (sort !== "name") active.push({ name: "sort", text: `Sort: ${sorts[sort as keyof typeof sorts]}` });
  const [year, firstMonth] = dhakaDate(now).split("-").map(Number);
  const months = Array.from({ length: 12 }, (_, offset) => {
    const month = new Date(Date.UTC(year, firstMonth - 1 + offset)).toISOString().slice(0, 7);
    return { month, count: catalog.items.filter((item) => deadlineMonth(item.cycle, now) === month).length };
  });

  const facet = ({ name, label, display, options }: typeof facets[number]) =>
    <label key={name}>{label}
      <select name={name} defaultValue={params.get(name) ?? ""}>
        <option value="">Any</option>
        {options.map((value) => <option key={value} value={value}>{display(value)}</option>)}
      </select>
    </label>;
  const groups = [
    ["Funding", ["funding", "coverage", "tuition", "noappfee"]],
    ["Eligibility", ["bangladesh", "degree", "field", "work"]],
    ["Spouse", ["spouse", "spousework"]],
    ["Deadlines", ["prepare", "window", "month", "year", "intake"]],
    ["Provider and verification", ["provider", "type", "status", "verified"]],
  ] as const;

  const filterControls = <>
    <form key={pageLink(1)} id="explorer-filters" action="/scholarships" method="get" className="filters scholarship-filters" aria-label="Filter scholarships">
      <label>Search <input name="q" placeholder="Name, provider or field" defaultValue={query} maxLength={120} /></label>
      {facets.filter(({ name }) => name === "country").map(facet)}
      <label>Sort by <select name="sort" defaultValue={sort}>
        {Object.entries(sorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <div className="scholarship-groups">
        {groups.map(([title, names]) => {
          const groupNames: readonly string[] = names;
          const entries = facets.filter(({ name, options }) => groupNames.includes(name) && options.length);
          const shortcuts = quick.filter(([name]) => groupNames.includes(name));
          const selectedCount = entries.filter(({ name }) => params.has(name)).length;
          return <details key={title} className="filter-group" open={selectedCount > 0 || undefined}>
            <summary>{title}{selectedCount > 0 && <span className="filter-count">{selectedCount} active</span>}</summary>
            {shortcuts.length > 0 && <div className="chips group-chips">{shortcuts.map(([name, value, label]) => {
              const selected = params.get(name) === value;
              return <Link key={name} className="chip" prefetch={false} aria-current={selected ? "true" : undefined}
                href={withFilter(name, selected ? null : value)}>{selected && <Check size={14} aria-hidden="true" />}{label}</Link>;
            })}</div>}
            {entries.length > 0 && <div className="filters">{entries.map(facet)}</div>}
            {title === "Deadlines" && <details className="runway">
              <summary>Deadlines in the next 12 months</summary>
              <ol>{months.map(({ month, count }) => {
                const selected = params.get("month") === month;
                const content = <><span>{monthName(month, "short")}</span><strong>{count}</strong></>;
                return <li key={month}>{count || selected
                  ? <Link className="month" prefetch={false} aria-current={selected ? "true" : undefined}
                      aria-label={`${monthName(month)}: ${count} ${count === 1 ? "deadline" : "deadlines"}`}
                      href={withFilter("month", selected ? null : month)}>{content}</Link>
                  : <span className="month">{content}</span>}</li>;
              })}</ol>
            </details>}
            {title === "Spouse" && <Link className="standalone family-filter-link" href="/scholarships/family-shortlist">
              Spouse-friendly and fully funded shortlist <ArrowRight size={14} aria-hidden="true" />
            </Link>}
            {entries.length === 0 && <p className="muted">No options are recorded yet.</p>}
          </details>;
        })}
      </div>
      {view === "list" && <input type="hidden" name="view" value="list" />}
      {params.has("region") && <input type="hidden" name="region" value={params.get("region")!} />}
    </form>
  </>;
  const preparing = params.get("prepare") === "2028";
  const listing = <section className="award-results" key={pageLink(page)} aria-label="Scholarship search results">
    <nav className="funding-shortcuts collections" aria-label="Popular scholarship filters">
      <Link className="chip" data-tone="violet" href={withFilter("prepare", preparing ? null : "2028")} aria-current={preparing ? "page" : undefined}>
        <CalendarClock size={20} aria-hidden="true" />2028 Intake Preparation</Link>
      {quick.filter(([name]) => ["funding", "window", "bangladesh", "noappfee"].includes(name)).map(([name, value, label]) => {
        const selected = params.get(name) === value;
        const [Icon, tone] = collectionLooks[name];
        const matches = searchScholarships(catalog.items, new URLSearchParams({ [name]: value }), now).total;
        return <Link key={name} className="chip" data-tone={tone} href={withFilter(name, selected ? null : value)}
          aria-current={selected ? "true" : undefined}>{selected ? <Check size={20} aria-hidden="true" /> : <Icon size={20} aria-hidden="true" />}
          {label}<small>{matches}</small></Link>;
      })}
      <Link className="chip" data-tone="rose" href="/scholarships/family-shortlist"><HeartHandshake size={20} aria-hidden="true" />Spouse shortlist</Link>
    </nav>
    <div className="section-heading results"><h2>{total} {total === 1 ? "scholarship" : "scholarships"}</h2>
      <p className="muted results-note">Closed cycles are listed last.</p>
      <Link href="/compare">Compare saved awards</Link>
      <span className="view-switch" role="group" aria-label="Result layout">
        <Link href={withFilter("view", null)} scroll={false} aria-current={view === "cards" ? "true" : undefined}><LayoutGrid size={16} aria-hidden="true" />Cards</Link>
        <Link href={withFilter("view", "list")} scroll={false} aria-current={view === "list" ? "true" : undefined}><Rows3 size={16} aria-hidden="true" />List</Link>
      </span>
    </div>
    {active.length > 0 && <ul className="chips" aria-label="Active filters">{active.map(({ name, text }) =>
      <li key={name}><Link className="chip" prefetch={false} href={withFilter(name, null)}>
        <span className="sr-only">Remove filter </span>{text} <X size={14} aria-hidden="true" /></Link></li>)}
      <li><Link className="chip" href="/scholarships">Clear all filters</Link></li>
    </ul>}
    {items.length ? <div className={view === "list" ? "awards awards-list" : "awards"}>{items.map((item) => <ScholarshipCard key={item.slug} item={item} now={now} showCycle={preparing}
      universities={universities.filter((entry) => entry.scholarshipSlugs.includes(item.slug)).map(({ slug, name }) => ({ slug, name }))} />)}</div>
      : <p className="empty">{catalog.items.length
        ? "No scholarships match these filters. Try a different search or clear the filters."
        : "No scholarships are published in the catalogue yet."}</p>}
    {pages > 1 && <nav className="pagination" aria-label="Scholarship pages">
      {page > 1 && <Link href={pageLink(page - 1)} rel="prev">Previous page</Link>}
      <span>Page {page} of {pages}</span>
      {page < pages && <Link href={pageLink(page + 1)} rel="next">Next page</Link>}
    </nav>}
  </section>;
  return <div className="funding-search checkpoint">
    <Heading title={preparing ? "2028 Intake Preparation" : "Scholarships"} description={preparing
      ? "Explore master’s funding, including closed calls. Check each award for reviewed dates and tentative windows."
      : undefined} date={catalog.verifiedOn ?? undefined} />
    <SnapshotNotice />
    {preparing && <IntakeTimeline />}
    {owner.state === "error" ? <>
      <p role="status">Your account profile is unavailable. Try again later, or <Link href="/owner" prefetch={false}>manage sign-in</Link>.</p>
      <div className="search-workbench"><ExplorerFilters path="/scholarships" query={Object.fromEntries(params)} sortable>{filterControls}</ExplorerFilters>{listing}</div>
    </> : <ProfileStorage account={owner.state === "owner" ? { record: owner.record } : undefined}>
      <CatalogueCheck filters={filterControls} query={Object.fromEntries(params)}>{listing}</CatalogueCheck>
    </ProfileStorage>}
  </div>;
}
