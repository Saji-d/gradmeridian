import Link from "next/link";
import { destination } from "@/lib/catalog";
import { academicSelection, type DiscoveryQuery } from "@/lib/academic-discovery";
import { disciplines, type AcademicCatalog } from "@/lib/academic-schema";
import { AcademicList } from "./academic-list";
import { Button } from "./ui/button";
import type { AcademicKind } from "./scholarship-bookmarks";

export function AcademicDiscovery({ catalogue, kind, query = {}, savedOnly = false }: {
  catalogue: AcademicCatalog; kind: AcademicKind; query?: DiscoveryQuery; savedOnly?: boolean;
}) {
  const { universities, programs } = savedOnly ? catalogue : academicSelection(catalogue, kind, query);
  const institutions = new Map(catalogue.universities.map((item) => [item.slug, item]));
  const providers = [...new Set(catalogue.universities.flatMap((item) => item.rankings.map((ranking) => ranking.provider)))].sort();
  const languages = [...new Set(catalogue.programs.flatMap((item) => item.language ?? []))].sort();
  const field = (name: string) => typeof query[name] === "string" ? query[name] : "";
  const select = (name: string, label: string, options: readonly string[], display: (value: string) => string = (value) => value) =>
    <label>{label}<select name={name} defaultValue={field(name)}>
      <option value="">Any</option>
      {options.map((option) => <option key={option} value={option}>{display(option)}</option>)}
    </select></label>;

  return <>
    {!savedOnly && <>
      <form key={JSON.stringify(query)} className="filters scholarship-filters" action={`/${kind}`}>
        <label>Search<input name="q" type="search" maxLength={120} defaultValue={field("q")} /></label>
        {select("country", "Country", [...new Set(catalogue.universities.map(({ countryCode }) => countryCode))]
          .sort((a, b) => destination(a).localeCompare(destination(b))), destination)}
        {select("discipline", "Discipline", [...disciplines].sort())}
        {select("language", "Teaching language", languages)}
        {kind === "universities" && select("provider", "Ranking provider", providers)}
        {select("funding", "Scholarships", ["listed"], () => "Has linked catalogue awards")}
        <Button type="submit">Apply filters</Button>
      </form>
      {kind === "programs" && <p className="linked-action"><Link href="/disciplines">Explore academic disciplines</Link></p>}
    </>}
    <AcademicList kind={kind} savedOnly={savedOnly} items={kind === "universities" ? universities.map((item) => ({
      slug: item.slug, name: item.name, meta: [item.city, destination(item.countryCode)].filter(Boolean).join(", "),
      facts: {
        Country: destination(item.countryCode), City: item.city,
        Programmes: catalogue.programs.filter((program) => program.universitySlug === item.slug).map((program) => program.name).join(", ") || null,
        "Ranking providers": item.rankings.map((ranking) => ranking.provider).join(", ") || null,
      },
    })) : programs.map((item) => ({
      slug: item.slug, name: item.name, meta: [item.degree, institutions.get(item.universitySlug)?.name].filter(Boolean).join(" / "),
      facts: {
        University: institutions.get(item.universitySlug)?.name ?? null,
        Discipline: item.discipline, Degree: item.degree, "Duration (months)": item.durationMonths?.toString() ?? null,
        "Teaching language": item.language, "English requirements": item.englishRequirement,
        Tuition: item.tuitionNote, Deadline: item.deadlineNote,
      },
    }))} />
  </>;
}
