import Link from "next/link";
import { Heading } from "@/components/editorial";
import { FamilyDetails, FamilySummary } from "@/components/family-details";
import { destination } from "@/lib/catalog";
import { family, rank, spouseCanJoin, spouseCanWork } from "@/lib/family";
import { getScholarships } from "@/lib/scholarship-data";

export const metadata = { title: "Moving with a spouse" };

const choices = [["join", "Spouse can come"], ["together", "Can travel together"], ["work", "Spouse can work"]] as const;

export default async function FamilyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const chosen = choices.map(([name]) => name).filter((name) => raw[name] === "yes");
  const awards = (await getScholarships()).items;
  const items = family.items.filter((item) => chosen.every((name) =>
    name === "join" ? spouseCanJoin(item.code) : name === "work" ? spouseCanWork(item.code) : item.together.status === "yes"))
    .sort((a, b) => rank(a.code) - rank(b.code) || destination(a.code).localeCompare(destination(b.code)));
  const toggled = (name: string) => {
    const next = new URLSearchParams(chosen.map((entry) => [entry, "yes"]));
    if (next.has(name)) next.delete(name);
    else next.set(name, "yes");
    return next.size ? `/family?${next}` : "/family";
  };

  return <>
    <Heading title="Moving with a spouse"
      description="What official sources say about taking your husband or wife to a master’s from Bangladesh. This is immigration information, separate from whether you qualify for an award or what it pays."
      date={family.verifiedOn} />
    <div className="visa-index">
      <div>
    <p className="workspace-links"><Link href="/family/preparation">Country preparation guides</Link><Link href="/planner">Compare two-person study budgets</Link></p>
    <nav className="chips" aria-label="Spouse filters">{choices.map(([name, label]) =>
      <Link key={name} className="chip" prefetch={false} href={toggled(name)} aria-current={chosen.includes(name) ? "true" : undefined}>{label}</Link>)}</nav>
      </div>
      {items.length > 0 && <details className="visa-destinations">
        <summary>Jump to a destination</summary>
        <nav aria-label="Destination index">
          {items.map(({ code }) => <a key={code} href={`#${code}`}>{destination(code)}</a>)}
        </nav>
      </details>}
    </div>
    <div className="section-heading results"><h2>{items.length} {items.length === 1 ? "destination" : "destinations"}</h2></div>
    {items.length > 0 && <ul className="visa-matrix" aria-label="Answers at a glance">{items.map((item) => <li key={item.code}>
      <a href={`#${item.code}`}><strong>{destination(item.code)}</strong>
        {([["Come", item.spouseVisa.status], ["Together", item.together.status], ["Work", item.workRights.status]] as const).map(([label, status]) =>
          <span key={label} data-state={status === "yes" ? "yes" : status === "no" ? "no" : status === "unknown" ? "unknown" : "limited"}>
            {label}<span className="sr-only">: {status.replaceAll("_", " ")}</span></span>)}
      </a></li>)}</ul>}
    {items.length > 0 && <p className="visa-key"><span data-state="yes">Yes</span><span data-state="limited">With limits</span><span data-state="no">No</span><span data-state="unknown">Not confirmed</span></p>}
    {chosen.length > 0 && <p className="muted">Destinations where an answer is not confirmed are left out, not assumed to qualify.</p>}
    {items.length ? <div className="awards family-ledger">{items.map((item) => {
      const count = awards.filter(({ countryCode }) => countryCode === item.code).length;
      return <article className="award" key={item.code} id={item.code}>
        <div className="visa-place"><h3 className="award-title">{destination(item.code)}</h3>
        <FamilySummary record={item} />
        <p className="award-where">{item.spouseVisa.summary}</p>
        {count > 0 && <p><Link href={`/scholarships?country=${item.code}`} prefetch={false}>
          {count} {count === 1 ? "scholarship" : "scholarships"} in {destination(item.code)}</Link></p>}
        </div>
        {item.restrictions.length > 0 && <details className="visa-conditions">
          <summary>Conditions and restrictions <span className="muted">({item.restrictions.length})</span></summary>
          <ul>{item.restrictions.map((entry) => <li key={entry.text}>{entry.text}{entry.sourceUrl && <> <a href={entry.sourceUrl}>Official source</a></>}</li>)}</ul>
        </details>}
        <details><summary>Rules, money, statistics and sources<span className="sr-only"> for {destination(item.code)}</span></summary>
          <FamilyDetails record={item} /></details>
      </article>;
    })}</div> : <p className="empty">No destination is confirmed for all of these. <Link href="/family">Clear the filters</Link></p>}
  </>;
}
