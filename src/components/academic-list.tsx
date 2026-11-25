"use client";

import Link from "next/link";
import { useState } from "react";
import { Row } from "@/components/editorial";
import { BookmarkButton, useBookmarks, type AcademicKind } from "./scholarship-bookmarks";

export type AcademicRow = {
  slug: string;
  name: string;
  meta: string;
  facts: Record<string, string | null>;
};

export function AcademicList({ kind, items, savedOnly = false }: {
  kind: AcademicKind; items: AcademicRow[]; savedOnly?: boolean;
}) {
  const bookmarks = useBookmarks(kind);
  const [selected, setSelected] = useState<string[]>([]);
  const visible = savedOnly ? items.filter(({ slug }) => bookmarks.includes(slug)) : items;
  const compared = visible.filter(({ slug }) => selected.includes(slug));
  const label = kind === "universities" ? "University" : "Programme";

  if (!visible.length) return <p className="empty">{savedOnly
    ? <>No saved records available. <Link href={`/${kind}`}>Browse {kind}</Link></>
    : <>No records match these filters. <Link href={`/${kind}`}>Clear filters</Link></>}</p>;

  return <>
    {visible.length > 1 && <p className="linked-action">
      Select two or three to compare. <span role="status">{compared.length} selected.</span>
      {compared.length > 1 && <> <a href={`#${kind}-comparison`}>View comparison</a></>}
    </p>}
    <div className="listing">{visible.map(({ slug, name, meta }) => <Row key={slug} title={name} href={`/${kind}/${slug}`} meta={meta}>
      <div className="bookmark-controls">
        <BookmarkButton slug={slug} name={name} kind={kind} />
        {visible.length > 1 && <label>
          <input type="checkbox" checked={selected.includes(slug)}
            disabled={compared.length >= 3 && !selected.includes(slug)}
            onChange={({ target }) => setSelected((current) => target.checked
              ? [...current.filter((value) => visible.some((item) => item.slug === value)), slug]
              : current.filter((value) => value !== slug))} />
          Compare <span className="sr-only">{name}</span>
        </label>}
      </div>
    </Row>)}</div>
    {compared.length > 1 && <section className="detail-section" id={`${kind}-comparison`}>
      <h2>{label} comparison</h2>
      <div className="compare-scroll" tabIndex={0} role="region" aria-label={`${label} comparison`}>
        <table className="compare-table">
          <thead><tr><th scope="col">Criteria</th>{compared.map((item) =>
            <th scope="col" key={item.slug}><Link href={`/${kind}/${item.slug}`}>{item.name}</Link></th>)}</tr></thead>
          <tbody>{Object.keys(compared[0].facts).map((fact) => <tr key={fact}>
            <th scope="row">{fact}</th>{compared.map((item) =>
              <td key={item.slug}>{item.facts[fact] ?? "Not verified"}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
    </section>}
  </>;
}
