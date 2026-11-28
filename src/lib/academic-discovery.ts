import type { AcademicCatalog } from "./academic-schema";
import { the2027, theWorldRanking } from "./the-world-rankings";
import { searchWords } from "./scholarship-text";

export type DiscoveryQuery = Record<string, string | string[] | undefined>;

export function rankingProviders(university: AcademicCatalog["universities"][number]) {
  const providers = university.rankings.map(({ provider }) => provider);
  if (theWorldRanking(university.slug) && !providers.includes(the2027.provider)) providers.push(the2027.provider);
  return providers;
}

export function academicSelection(catalog: AcademicCatalog, kind: "universities" | "programs", query: DiscoveryQuery) {
  const value = (key: string) => typeof query[key] === "string" ? query[key].slice(0, 120).trim() : "";
  const terms = searchWords(value("q"));
  // Every typed word must start some word of the record, in any order, ignoring accents.
  const found = (...text: (string | null | undefined)[]) => {
    const words = searchWords(text.filter(Boolean).join(" "));
    return terms.every((term) => words.some((word) => word.startsWith(term)));
  };
  const country = value("country");
  const discipline = value("discipline");
  const provider = kind === "universities" ? value("provider") : "";
  const language = value("language");
  const funding = value("funding") === "listed";
  const universities = new Map(catalog.universities.map((item) => [item.slug, item]));
  const programMatches = (item: AcademicCatalog["programs"][number]) =>
    (!discipline || item.discipline === discipline) && (!language || item.language === language);
  const institutionMatches = (item: AcademicCatalog["universities"][number]) =>
    (!country || item.countryCode === country) &&
    (!provider || rankingProviders(item).includes(provider)) &&
    (!funding || item.scholarshipSlugs.length > 0);
  return {
    universities: kind === "universities" ? catalog.universities.filter((item) =>
      institutionMatches(item) && found(item.name, item.city) &&
      (!(discipline || language) || catalog.programs.some((program) => program.universitySlug === item.slug && programMatches(program)))) : [],
    programs: kind === "programs" ? catalog.programs.filter((item) => {
      const university = universities.get(item.universitySlug);
      return university && institutionMatches(university) && programMatches(item) &&
        found(item.name, item.discipline, university.name, university.city);
    }) : [],
  };
}
