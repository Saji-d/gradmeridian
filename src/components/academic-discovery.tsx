import Link from "next/link";
import { destination } from "@/lib/catalog";
import { academicSelection, type DiscoveryQuery } from "@/lib/academic-discovery";
import { disciplines, type AcademicCatalog } from "@/lib/academic-schema";
import { academicRows } from "@/lib/academic-rows";
import { ExplorerFilters } from "./explorer-filters";
import { AcademicList } from "./academic-list";
import { FilterChips } from "./filter-chips";
import { Button } from "./ui/button";
import type { AcademicKind } from "./scholarship-bookmarks";

export function AcademicDiscovery({ catalogue, kind, query = {}, savedOnly = false }: {
  catalogue: AcademicCatalog; kind: AcademicKind; query?: DiscoveryQuery; savedOnly?: boolean;
}) {
  const selection = savedOnly ? catalogue : academicSelection(catalogue, kind, query);
  const rows = academicRows(catalogue, kind, selection);
  const providers = [...new Set(catalogue.universities.flatMap((item) => item.rankings.map((ranking) => ranking.provider)))].sort();
  const languages = [...new Set(catalogue.programs.flatMap((item) => item.language ?? []))].sort();
  const field = (name: string) => typeof query[name] === "string" ? query[name] : "";
  const select = (name: string, label: string, options: readonly string[], display: (value: string) => string = (value) => value) =>
    <label>{label}<select name={name} defaultValue={field(name)}>
      <option value="">Any</option>
      {options.map((option) => <option key={option} value={option}>{display(option)}</option>)}
    </select></label>;
  const noun = kind === "universities"
    ? rows.length === 1 ? "university" : "universities"
    : rows.length === 1 ? "programme" : "programmes";

  if (savedOnly) return <AcademicList kind={kind} savedOnly items={rows} />;
  return <div className="search-workbench academic-workbench">
    <ExplorerFilters path={`/${kind}`} query={query}>
      <form key={JSON.stringify(query)} className="filters scholarship-filters academic-filters" action={`/${kind}`} aria-label={`Filter ${kind}`}>
        <label>Search<input name="q" type="search" maxLength={120} defaultValue={field("q")} /></label>
        {select("country", "Country", [...new Set(catalogue.universities.map(({ countryCode }) => countryCode))]
          .sort((a, b) => destination(a).localeCompare(destination(b))), destination)}
        {select("discipline", "Discipline", [...disciplines].sort())}
        {select("language", "Teaching language", languages)}
        {kind === "universities" && select("provider", "Ranking provider", providers)}
        {select("funding", "Scholarships", ["listed"], () => "Has linked catalogue awards")}
        <Button type="submit">Apply filters</Button>
      </form>
    </ExplorerFilters>
    <section aria-label="Academic results">
      <FilterChips path={`/${kind}`} query={query} labels={{
        q: ["Search"], country: ["Country", destination], discipline: ["Discipline"], language: ["Teaching language"],
        ...(kind === "universities" && { provider: ["Ranking provider"] as [string] }),
        funding: ["Scholarships", () => "linked awards"],
      }} />
      <div className="section-heading results"><h2>{rows.length} {noun}</h2>
        {kind === "programs" && <Link className="standalone" href="/disciplines">Explore academic disciplines</Link>}
      </div>
      <AcademicList kind={kind} items={rows} />
    </section>
  </div>;
}
