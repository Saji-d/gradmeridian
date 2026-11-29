import Link from "next/link";
import { destination } from "@/lib/catalog";
import { deadlineMonth, monthName } from "@/lib/deadline";
import { fundingCategory, fundingLabel } from "@/lib/scholarship-search";
import type { Scholarship } from "@/lib/scholarship-schema";

function counts(items: Scholarship[], category: (item: Scholarship) => string | null) {
  const grouped = new Map<string, number>();
  for (const item of items) {
    const key = category(item);
    if (key) grouped.set(key, (grouped.get(key) ?? 0) + 1);
  }
  return [...grouped];
}

function Breakdown({ rows, facet, label, total, className }: {
  className?: string;
  rows: [string, number][];
  facet: string;
  label: (value: string) => string;
  total?: number;
}) {
  const scale = total ?? Math.max(...rows.map(([, count]) => count));
  return <ul className={`chart-breakdown ${className ?? ""}`}>{rows.map(([value, count]) => <li key={value}>
    <Link prefetch={false} href={`/scholarships?${new URLSearchParams({ [facet]: value })}`}>
      <span>{label(value)}</span><strong>{count}<span className="sr-only"> {count === 1 ? "award" : "awards"}</span></strong>
      {className === "chart-columns"
        ? <svg viewBox={`0 0 1 ${scale}`} preserveAspectRatio="none" aria-hidden="true">
          <rect className="chart-track" width={1} height={scale} />
          <rect className="chart-fill" y={scale - count} width={1} height={count} />
        </svg>
        : <svg viewBox={`0 0 ${scale} 1`} preserveAspectRatio="none" aria-hidden="true">
          <rect className="chart-track" width={scale} height={1} />
          <rect className="chart-fill" width={count} height={1} />
        </svg>}
    </Link>
  </li>)}</ul>;
}

export function CatalogueSummary({ items, now }: { items: Scholarship[]; now: Date }) {
  const months = counts(items, (item) => deadlineMonth(item.cycle, now)).sort(([a], [b]) => a.localeCompare(b));
  const funding = counts(items, fundingCategory).sort(([a, countA], [b, countB]) =>
    Number(a === "unknown") - Number(b === "unknown") || countB - countA || a.localeCompare(b));
  const destinations = counts(items, (item) => item.countryCode)
    .sort(([a, countA], [b, countB]) => countB - countA || destination(a).localeCompare(destination(b))).slice(0, 4);
  const undated = items.filter((item) => !item.cycle?.closes).length;

  return <section className="catalogue-summary" aria-labelledby="catalogue-summary">
    <div className="catalogue-heading">
      <h2 id="catalogue-summary">Scholarship catalogue</h2>
      <Link className="standalone" href="/scholarships">{items.length} published awards</Link>
    </div>
    {items.length === 0 ? <p className="empty">No awards are published yet.</p> : <div className="catalogue-charts">
      <section className="surface-register">
        <h3>Upcoming deadlines by month</h3>
        <p>{undated ? `${undated} ${undated === 1 ? "award has" : "awards have"} no recorded closing date.`
          : "All published awards have a recorded closing date."}</p>
        {months.length > 0 ? <Breakdown className="chart-columns" rows={months} facet="month" label={(value) => monthName(value, "short")} />
          : <p>No upcoming deadlines are recorded.</p>}
      </section>
      <section className="surface-register">
        <h3>Funding breakdown</h3>
        <p>Share of published awards by funding type.</p>
        <Breakdown className="chart-chips" rows={funding} facet="funding" label={fundingLabel} total={items.length} />
      </section>
      <section className="surface-register">
        <h3>Top destinations</h3>
        <p>Destinations with the most published awards.</p>
        <Breakdown rows={destinations} facet="country" label={destination} />
      </section>
    </div>}
  </section>;
}
