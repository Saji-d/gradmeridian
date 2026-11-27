"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Row } from "@/components/editorial";
import { LocalBackup, useLocalRecord } from "@/features/workspace/local-record";
import { z } from "zod";
import { useAccountMode } from "@/features/sync/account";
import { bookmarkSchema } from "@/features/sync/records";
import { unreadIntakeAnnouncements } from "@/lib/intake-notifications";
import type { IntakeAnnouncement } from "@/lib/intake-preparation";
import * as store from "@/features/sync/store";

const storageKey = "gradmeridian-bookmarks-v1";
export type AcademicKind = "universities" | "programs";
const kinds = ["scholarships", "universities", "programs"] as const;
const slug = z.string().max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
type Bookmarks = z.infer<typeof bookmarkSchema>;
const empty: Bookmarks = { version: 1, scholarships: [], universities: [], programs: [] };

function legacyKey(kind: typeof kinds[number]) {
  return kind === "scholarships" ? "gradmeridian.scholarship-bookmarks" : `gradmeridian.${kind}-bookmarks`;
}

function legacyRead(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return Array.isArray(parsed) ? [...new Set(parsed.filter((value): value is string => slug.safeParse(value).success))] : [];
  } catch {
    return [];
  }
}

function currentBookmarks() {
  const value = localStorage.getItem(storageKey);
  if (value !== null) return bookmarkSchema.parse(JSON.parse(value));
  return { ...empty, scholarships: legacyRead(legacyKey("scholarships")),
    universities: legacyRead(legacyKey("universities")), programs: legacyRead(legacyKey("programs")) };
}

/** The saved bookmarks in the form the restore button accepts, including ones still under the older keys. */
export function bookmarkBackup() {
  const saved = localStorage.getItem(storageKey);
  if (saved !== null) return saved;
  return kinds.some((kind) => localStorage.getItem(legacyKey(kind)) !== null) ? JSON.stringify(currentBookmarks()) : null;
}

function writeBookmarks(value: Bookmarks) {
  localStorage.setItem(storageKey, JSON.stringify(bookmarkSchema.parse(value)));
  for (const kind of kinds) localStorage.removeItem(legacyKey(kind));
  window.dispatchEvent(new StorageEvent("storage", { key: storageKey }));
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function useBookmarks(kind?: AcademicKind) {
  const saved = useSyncExternalStore(subscribe, () => {
    try { return JSON.stringify(currentBookmarks()[kind ?? "scholarships"]); }
    catch { return "[]"; }
  }, () => "[]");
  const mode = useAccountMode();
  if (mode !== "browser") {
    const value = mode === "account" ? store.entry("bookmarks").value as Bookmarks | undefined : undefined;
    return value?.[kind ?? "scholarships"] ?? [];
  }
  return [...new Set(JSON.parse(saved) as string[])];
}

export function IntakeNotifications({ announcements, names }: { announcements: IntakeAnnouncement[]; names: Record<string, string> }) {
  const mode = useAccountMode();
  const localRead = useSyncExternalStore(subscribe, () => {
    try { return JSON.stringify(currentBookmarks().readIntakes ?? []); }
    catch { return "[]"; }
  }, () => "[]");
  const saved = useBookmarks();
  const [error, setError] = useState(false);
  const account = mode === "account" ? store.entry("bookmarks").value as Bookmarks | undefined : undefined;
  const read: string[] = mode === "browser" ? JSON.parse(localRead) : account?.readIntakes ?? [];
  const unread = unreadIntakeAnnouncements(announcements, saved, read);

  const status = mode === "loading" ? "Loading saved awards…" :
    unread.length ? `${unread.length} unread` : "No unread updates for your bookmarks.";

  return <section className="detail-section" aria-labelledby="intake-updates">
    <h2 id="intake-updates">Application cycle updates</h2>
    <p role="status">{status}</p>
    <ul>{unread.map(({ id, slug, intake, source }) => <li key={id}>
      <p><Link href={`/scholarships/${slug}#intake-preparation`}>{names[slug] ?? slug}</Link> · {intake} · <a href={source}>Official call</a></p>
      <Button variant="outline" onClick={() => {
        const markRead = (current: Bookmarks) => ({ ...current, readIntakes: [...new Set([...(current.readIntakes ?? []), id])] });
        try {
          if (mode === "account") setError(!store.change("bookmarks", empty, markRead));
          if (mode === "browser") {
            writeBookmarks(markRead(currentBookmarks()));
            setError(false);
          }
        } catch { setError(true); }
      }} aria-label={`Mark ${names[slug] ?? slug} ${intake} update as read`}>Mark as read</Button>
    </li>)}</ul>
    {error && <p role="status">This update could not be marked as read.</p>}
  </section>;
}

export function BookmarksBackup() {
  const storage = useLocalRecord(storageKey, bookmarkSchema, empty);
  const [warning, setWarning] = useState("");
  useEffect(() => {
    // The signed-in owner's bookmarks are never written to browser storage.
    if (storage.account) return;
    function migrate() {
      try {
        if (kinds.some((kind) => localStorage.getItem(legacyKey(kind)) !== null)) writeBookmarks(currentBookmarks());
      } catch {
        setWarning("Existing bookmarks could not be prepared for backup. Check browser storage before clearing data.");
      }
    }
    migrate();
  }, [storage.account]);
  return warning ? <p role="status">{warning}</p> : storage.record && <LocalBackup storage={storage} name="gradmeridian-bookmarks" />;
}

export function BookmarkButton({ slug, name, kind }: { slug: string; name?: string; kind?: AcademicKind }) {
  const saved = useBookmarks(kind).includes(slug);
  const mode = useAccountMode();
  const [error, setError] = useState(false);
  // The intent is fixed at the click, so replaying it on a newer saved copy cannot undo it.
  const set = (wanted: boolean) => (current: Bookmarks) => {
    const group = kind ?? "scholarships";
    const others = current[group].filter((entry) => entry !== slug);
    return { ...current, [group]: wanted ? [...others, slug] : others };
  };
  return <div className="bookmark-action">
    <Button type="button" variant="outline" aria-pressed={saved} aria-label={name ? `Bookmark ${name}` : "Bookmark"} onClick={() => {
      try {
        if (mode !== "browser") {
          setError(!store.change("bookmarks", empty, set(!saved)));
          return;
        }
        writeBookmarks(set(!currentBookmarks()[kind ?? "scholarships"].includes(slug))(currentBookmarks()));
        setError(false);
      } catch {
        setError(true);
      }
    }}><Bookmark size={16} aria-hidden="true" fill={saved ? "currentColor" : "none"} /><span className="bookmark-label">Bookmark</span></Button>
    {error && <p role="status">{mode === "browser" ? "Browser storage is unavailable." : "Your account could not be reached."}</p>}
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
    <p>{bookmarks.length ? "Your saved scholarships are currently unavailable in the catalogue." : "Save scholarships to find them here."}</p>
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
      href={`/scholarships/${item.slug}`} meta={`${item.destination}, funding: ${item.funding.toLowerCase()}`}>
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
