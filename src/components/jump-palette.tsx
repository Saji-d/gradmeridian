"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Search, X } from "lucide-react";
import { searchWords } from "@/lib/scholarship-text";

type Entry = { href: string; label: string; kind: string; extra?: string; terms?: string };

export function JumpPalette() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [entries, setEntries] = useState<Entry[]>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const router = useRouter();
  const path = usePathname();

  async function open() {
    if (dialog.current?.open) return;
    setQuery("");
    setActive(0);
    setFailed(false);
    dialog.current?.showModal();
    if (entries) return;
    try {
      const response = await fetch("/search-index");
      if (!response.ok) throw new Error();
      setEntries(await response.json());
    } catch {
      setFailed(true);
    }
  }

  useEffect(() => {
    function shortcut(event: globalThis.KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        void open();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  });
  useEffect(() => dialog.current?.close(), [path]);

  const words = searchWords(query);
  const results = (entries ?? []).filter((entry) => {
    const tokens = searchWords(`${entry.label} ${entry.kind} ${entry.extra ?? ""} ${entry.terms ?? ""}`);
    return words.every((word) => tokens.some((token) => token.startsWith(word)));
  }).slice(0, 30);
  const index = Math.min(active, Math.max(0, results.length - 1));

  function keys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = (index + (event.key === "ArrowDown" ? 1 : -1) + results.length) % (results.length || 1);
      setActive(next);
      document.getElementById(`jump-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && results[index]) {
      event.preventDefault();
      dialog.current?.close();
      router.push(results[index].href);
    }
  }

  return <>
    <button type="button" className="jump" aria-label="Jump to a page or record" onClick={() => void open()}>
      <Search size={18} aria-hidden="true" /> <kbd aria-hidden="true">Ctrl K</kbd>
    </button>
    <dialog ref={dialog} className="palette" aria-label="Jump to"
      onClick={(event) => { if (event.target === dialog.current) dialog.current?.close(); }}>
      <div className="palette-bar">
        <input autoFocus value={query} placeholder="Scholarship, university, programme or page" aria-label="Jump to"
          role="combobox" aria-expanded={results.length > 0} aria-controls={results.length ? "jump-results" : undefined} aria-activedescendant={results.length ? `jump-${index}` : undefined}
          onChange={(event) => { setQuery(event.target.value); setActive(0); }} onKeyDown={keys} />
        <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}><X size={18} aria-hidden="true" /></button>
      </div>
      {failed ? <p role="status">The list could not be loaded. Close this and try again.</p>
        : !entries ? <p role="status">Loading…</p>
        : !results.length ? <p role="status">Nothing matches. Try a country, provider or subject.</p>
        : <ul id="jump-results" role="listbox" aria-label="Results">
          {results.map((entry, position) => <li key={entry.href} role="presentation">
            <Link id={`jump-${position}`} role="option" aria-selected={position === index} data-active={position === index || undefined}
              href={entry.href} prefetch={false} tabIndex={-1} onClick={() => dialog.current?.close()}>
              <span>{entry.label}</span><small>{entry.extra ?? entry.kind}</small>
            </Link>
          </li>)}
        </ul>}
    </dialog>
  </>;
}
