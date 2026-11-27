"use client";

import Link from "next/link";
import { useId, useRef, type ReactNode } from "react";
import { ArrowDownUp, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "./ui/button";

export function ExplorerFilters({ path, query, children, sortable = false }: {
  path: string;
  query: Record<string, string | string[] | undefined>;
  children: ReactNode;
  sortable?: boolean;
}) {
  const id = useId();
  const title = useId();
  const sheet = useRef<HTMLElement>(null);
  return <>
    <div className="explorer-toolbar">
      <form action={path} role="search" aria-label="Search results">
        {Object.entries(query).map(([name, value]) => name !== "q" && name !== "page" && typeof value === "string"
          ? <input key={name} type="hidden" name={name} value={value} /> : null)}
        <label className="sr-only" htmlFor={id + "-search"}>Search</label>
        <input id={id + "-search"} name="q" type="search" placeholder="Search" maxLength={120} defaultValue={typeof query.q === "string" ? query.q : ""} key={String(query.q)} />
        <Button aria-label="Submit search"><Search size={17} aria-hidden="true" /></Button>
      </form>
      <Button type="button" variant="outline" popoverTarget={id}><SlidersHorizontal size={16} aria-hidden="true" /> Filter</Button>
      {sortable && <Button type="button" variant="outline" popoverTarget={id} onClick={() => {
        requestAnimationFrame(() => sheet.current?.querySelector<HTMLSelectElement>('select[name="sort"]')?.focus());
      }}><ArrowDownUp size={16} aria-hidden="true" /> Sort</Button>}
    </div>
    <aside className="filter-pane explorer-sheet" ref={sheet} popover="auto" id={id} aria-labelledby={title}>
      <header className="sheet-heading"><h2 id={title}>Filters</h2>
        <Button type="button" variant="outline" popoverTarget={id} popoverTargetAction="hide" aria-label="Close filters"><X size={18} aria-hidden="true" /></Button>
      </header>
      <div className="sheet-content">{children}</div>
      <div className="sheet-actions">
        <Button type="submit" form="explorer-filters">Apply filters</Button>
        <Link href={path} onClick={() => {
          sheet.current?.querySelector("form")?.reset();
          if (sheet.current?.matches(":popover-open")) sheet.current.hidePopover();
        }}>Clear filters</Link>
      </div>
    </aside>
  </>;
}
