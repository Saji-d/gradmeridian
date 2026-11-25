"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Row } from "@/components/editorial";

const storageKey = "gradmeridian.scholarship-bookmarks";
export type AcademicKind = "universities" | "programs";

function keyFor(kind?: AcademicKind) {
  return kind ? `gradmeridian.${kind}-bookmarks` : storageKey;
}
const changed = "gradmeridian:bookmarks";

function snapshot(kind?: AcademicKind) {
  try {
    return localStorage.getItem(keyFor(kind)) ?? "[]";
  } catch {
    return "[]";
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changed, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changed, callback);
  };
}

function read(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? [...new Set(parsed.filter((entry): entry is string =>
      typeof entry === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry)))] : [];
  } catch {
    return [];
  }
}

export function useBookmarks(kind?: AcademicKind) {
  return read(useSyncExternalStore(subscribe, () => snapshot(kind), () => "[]"));
}

export function BookmarkButton({ slug, name, kind }: { slug: string; name?: string; kind?: AcademicKind }) {
  const saved = useBookmarks(kind).includes(slug);
  const [error, setError] = useState(false);
  return <div className="bookmark-action">
    <Button type="button" variant="outline" aria-pressed={saved} aria-label={name ? `Bookmark ${name}` : "Bookmark"} onClick={() => {
      const current = read(snapshot(kind));
      try {
        localStorage.setItem(keyFor(kind), JSON.stringify(current.includes(slug)
          ? current.filter((entry) => entry !== slug) : [...current, slug]));
        window.dispatchEvent(new Event(changed));
        setError(false);
      } catch {
        setError(true);
      }
    }}><Bookmark size={16} aria-hidden="true" fill={saved ? "currentColor" : "none"} />Bookmark</Button>
    {error && <p role="status">Browser storage is unavailable.</p>}
  </div>;
}

export type SavedScholarship = {
  slug: string; name: string; destination: string; funding: string; tuition: string | null;
  deadline: string | null; cycle: string | null; notes: string | null; eligibility: string | null; english: string | null;
};

export function BookmarkLibrary({ items, compare }: { items: SavedScholarship[]; compare: boolean }) {
  const bookmarks = useBookmarks();
  const saved = items.filter((item) => bookmarks.includes(item.slug));
  const [selected, setSelected] = useState<string[]>([]);
  const compared = saved.filter(({ slug }) => selected.includes(slug));

  if (!saved.length) return <div className="empty">
    <p>{bookmarks.length ? "Your saved scholarships are currently unavailable in the catalogue." : "Save scholarships to find them here on this browser."}</p>
    <Link href="/scholarships">Browse scholarships</Link>
  </div>;

  const rows = [
    ["Destination", "destination"], ["Funding", "funding"], ["Tuition coverage", "tuition"],
    ["Cycle", "cycle"], ["Deadline", "deadline"], ["Application notes", "notes"],
    ["Bangladesh eligibility", "eligibility"], ["English requirements", "english"],
  ] as const;
  return <>
    {compare && saved.length === 1 && <p className="empty">Save one more scholarship to compare. <Link href="/scholarships">Browse scholarships</Link></p>}
    {!compare && saved.length > 1 && <p className="linked-action"><Link href="/compare">Compare saved scholarships</Link></p>}
    {compare && <p className="linked-action"><Link href="/bookmarks">← Bookmarks</Link></p>}
    <div className="listing">{saved.map((item) => <Row key={item.slug} title={item.name}
      href={`/scholarships/${item.slug}`} meta={`${item.destination} / ${item.funding}`}>
      <div className="bookmark-controls">
        <BookmarkButton slug={item.slug} name={item.name} />
        {compare && saved.length > 1 && <label>
          <input type="checkbox" checked={selected.includes(item.slug)}
            disabled={compared.length >= 3 && !selected.includes(item.slug)}
            onChange={({ target }) => setSelected((current) => target.checked
              ? [...current.filter((slug) => saved.some((entry) => entry.slug === slug)), item.slug]
              : current.filter((slug) => slug !== item.slug))} />
          Compare <span className="sr-only">{item.name}</span>
        </label>}
      </div>
    </Row>)}</div>
    {compared.length > 1 && <section className="detail-section">
      <h2>Side-by-side comparison</h2>
      <div className="compare-scroll" tabIndex={0} role="region" aria-label="Scholarship comparison">
        <table className="compare-table">
          <thead><tr><th scope="col">Criteria</th>
            {compared.map((item) => <th scope="col" key={item.slug}>{item.name}</th>)}</tr></thead>
          <tbody>{rows.map(([label, key]) => <tr key={key}><th scope="row">{label}</th>
            {compared.map((item) => <td key={item.slug}>{item[key] ?? "Not verified"}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </section>}
  </>;
}
