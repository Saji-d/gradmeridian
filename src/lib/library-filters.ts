import { searchWords } from "./scholarship-text.ts";

export type LibraryEntry = { text: string; skills: string[]; type: string; access: string };
type Query = Record<string, string | string[] | undefined>;

export const libraryFacets = ["skill", "type", "access"] as const;
type Facet = typeof libraryFacets[number];

const labels: Record<string, string> = {
  "ai-tools": "AI tools", pdf: "PDF", official: "Official IELTS provider", "third-party": "Third-party provider",
  free_registration: "Free with registration", both: "Academic and General Training",
};

export function libraryLabel(value: string) {
  return labels[value] ?? value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ");
}

const valuesOf = (entry: LibraryEntry, facet: Facet) => facet === "skill" ? entry.skills : [entry[facet]];

/** Search and filters over recorded values. Each option's count applies the other filters. */
export function filterLibrary<T>(items: T[], describe: (item: T) => LibraryEntry, query: Query) {
  const value = (name: string) => typeof query[name] === "string" ? query[name].trim().slice(0, 120) : "";
  const terms = searchWords(value("q"));
  const entries = items.map((item) => ({ item, entry: describe(item) }));
  const searched = entries.filter(({ entry }) => {
    const words = searchWords(entry.text);
    return terms.every((term) => words.some((word) => word.startsWith(term)));
  });
  const matches = (entry: LibraryEntry, skip?: Facet) => libraryFacets.every((facet) =>
    facet === skip || !value(facet) || valuesOf(entry, facet).includes(value(facet)));

  const options = Object.fromEntries(libraryFacets.map((facet) => {
    const others = searched.filter(({ entry }) => matches(entry, facet));
    const all = [...new Set(entries.flatMap(({ entry }) => valuesOf(entry, facet)))]
      .sort((a, b) => libraryLabel(a).localeCompare(libraryLabel(b)));
    return [facet, all.map((option) => ({
      value: option, count: others.filter(({ entry }) => valuesOf(entry, facet).includes(option)).length,
    }))];
  })) as Record<Facet, { value: string; count: number }[]>;

  return { items: searched.filter(({ entry }) => matches(entry)).map(({ item }) => item), options };
}
