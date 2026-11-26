import { Search } from "lucide-react";
import { libraryFacets, libraryLabel, type filterLibrary } from "@/lib/library-filters";
import { Button } from "./ui/button";

const names = { skill: "Skill", type: "Type", access: "Access cost" };

export function LibraryFilterForm({ path, query, options }: {
  path: string; query: Record<string, string | string[] | undefined>;
  options: ReturnType<typeof filterLibrary>["options"];
}) {
  const field = (name: string) => typeof query[name] === "string" ? query[name] : "";
  return <form key={JSON.stringify(query)} action={path} className="filters scholarship-filters library-filters" aria-label="Filter this list">
    <label>Search<input name="q" type="search" maxLength={120} defaultValue={field("q")} /></label>
    {libraryFacets.map((facet) => <label key={facet}>{names[facet]}
      <select name={facet} defaultValue={field(facet)}>
        <option value="">Any</option>
        {options[facet].map(({ value, count }) => <option key={value} value={value}>{libraryLabel(value)} ({count})</option>)}
      </select>
    </label>)}
    <Button type="submit"><Search size={16} aria-hidden="true" /> Apply filters</Button>
  </form>;
}
