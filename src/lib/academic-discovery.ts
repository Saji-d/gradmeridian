import type { AcademicCatalog } from "./academic-schema";

export type DiscoveryQuery = Record<string, string | string[] | undefined>;

export function academicSelection(catalog: AcademicCatalog, kind: "universities" | "programs", query: DiscoveryQuery) {
  const value = (key: string) => typeof query[key] === "string" ? query[key].slice(0, 120).trim() : "";
  const search = value("q").toLowerCase();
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
    (!provider || item.rankings.some((ranking) => ranking.provider === provider)) &&
    (!funding || item.scholarshipSlugs.length > 0);
  return {
    universities: kind === "universities" ? catalog.universities.filter((item) =>
      institutionMatches(item) && (!search || item.name.toLowerCase().includes(search)) &&
      (!(discipline || language) || catalog.programs.some((program) => program.universitySlug === item.slug && programMatches(program)))) : [],
    programs: kind === "programs" ? catalog.programs.filter((item) => {
      const university = universities.get(item.universitySlug);
      return university && institutionMatches(university) && programMatches(item) &&
        (!search || `${item.name} ${university.name}`.toLowerCase().includes(search));
    }) : [],
  };
}
