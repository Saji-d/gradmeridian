"use client";

import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";
import type { AcademicRow } from "@/lib/academic-rows";
import { BookmarkButton, useBookmarks, type AcademicKind } from "./scholarship-bookmarks";
import { ShowMore } from "./show-more";

function Fact({ label, value }: { label: string; value: string | null }) {
  return <div><dt>{label}</dt><dd className={value ? undefined : "unknown"}>{value ?? "Not verified"}</dd></div>;
}

export function AcademicList({ kind, items, savedOnly = false }: {
  kind: AcademicKind; items: AcademicRow[]; savedOnly?: boolean;
}) {
  const bookmarks = useBookmarks(kind);
  const [selected, setSelected] = useState<string[]>([]);
  const visible = savedOnly ? items.filter(({ slug }) => bookmarks.includes(slug)) : items;
  const compared = visible.filter(({ slug }) => selected.includes(slug));
  const label = kind === "universities" ? "University" : "Programme";

  if (!visible.length) return <div className="empty">{savedOnly
    ? <><p>No saved records available.</p><Link href={`/${kind}`}>Browse {kind}</Link></>
    : <><p>No records match these filters.</p><Link href={`/${kind}`}>Show all {kind}</Link></>}</div>;

  const comparisonRows = [
    ...compared[0]?.facts.map(([name], index) => [name, compared.map((item) => item.facts[index][1])] as const) ?? [],
    ...compared[0]?.notes.map(([name], index) => [name, compared.map((item) => item.notes[index][1])] as const) ?? [],
    ...(kind === "universities" ? [["Ranking profiles", compared.map((item) => item.rankings.join("; ") || null)] as const] : []),
    ["Sources checked", compared.map((item) => item.verifiedOn)] as const,
  ];

  return <>

    <ShowMore noun={kind === "universities" ? "universities" : "programmes"} step={6} className="awards academic-rows">
      {visible.map((item) => <article className="award" key={item.slug}>
        <div className="award-head">
          <span className="monogram" data-hue={[...item.slug].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 6} aria-hidden="true">
            {item.name.replace(/\b(University|of|the|The)\b/g, "").trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("")}</span>
          <div>
            <h3 className="award-title"><Link href={`/${kind}/${item.slug}`} prefetch={false}>{item.name}</Link></h3>
            <p className="award-where">{item.place}</p>
          </div>
          <BookmarkButton slug={item.slug} name={item.name} kind={kind} />
        </div>
        <dl className="key-facts">
          {item.facts.filter(([name]) => name !== "Country" && name !== "City")
            .map(([name, value]) => <Fact key={name} label={name} value={value} />)}
        </dl>
        {item.notes.length > 0 && <dl className="record-notes">
          {item.notes.filter(([name]) => name !== "English requirement")
            .map(([name, value]) => <Fact key={name} label={name} value={value} />)}
        </dl>}

        <div className="record-foot">
          <details className="academic-evidence">
            <summary>Sources &amp; Verification</summary>
            <p>Sources checked {item.verifiedOn}</p>
            {item.rankings.length > 0 && <p>Ranking profiles: {item.rankings.join("; ")}</p>}
            <Link href={`/${kind}/${item.slug}`} prefetch={false}>View full record</Link>
          </details>
          {visible.length > 1 && <label>
            <input type="checkbox" checked={selected.includes(item.slug)}
              disabled={compared.length >= 3 && !selected.includes(item.slug)}
              onChange={({ target }) => setSelected((current) => target.checked
                ? [...current.filter((value) => visible.some((entry) => entry.slug === value)), item.slug]
                : current.filter((value) => value !== item.slug))} />
            Compare <span className="sr-only">{item.name}</span>
          </label>}
        </div>
      </article>)}
    </ShowMore>
    {compared.length > 1 && <section className="detail-section comparison" id={`${kind}-comparison`}>
      <h2>{label} comparison</h2>
      <div className="compare-scroll" tabIndex={0} role="region" aria-label={`${label} comparison`}>
        <table className="compare-table">
          <thead><tr><th scope="col">Criteria</th>{compared.map((item) =>
            <th scope="col" key={item.slug}><Link href={`/${kind}/${item.slug}`}>{item.name}</Link><small>{item.place}</small></th>)}</tr></thead>
          <tbody>{comparisonRows.map(([name, values]) => <tr key={name}>
            <th scope="row">{name}</th>{values.map((value, index) =>
              <td key={compared[index].slug} className={value ? undefined : "unknown"}>{value ?? "Not verified"}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
    </section>}
    {visible.length > 1 && <div className={compared.length ? "compare-tray" : "sr-only"}>
      <p><span role="status">{compared.length} selected.</span> {compared.length === 1 ? "Choose one more." : compared.length === 3 ? "Three is the limit." : null}</p>
      <ul aria-label="Selected for comparison">{compared.map((item) => <li key={item.slug}>
        <button type="button" className="chip" aria-label={`Remove ${item.name} from comparison`}
          onClick={() => setSelected((current) => current.filter((value) => value !== item.slug))}>
          <span>{item.name}</span><X size={14} aria-hidden="true" />
        </button>
      </li>)}</ul>
      {compared.length > 1 && <a className="standalone" href={`#${kind}-comparison`}>View comparison</a>}
    </div>}
  </>;
}
