import type { AcademicCatalog } from "./academic-schema.ts";
import { destination } from "./catalog";
import { the2027, theWorldRanking } from "./the-world-rankings";
import { formatDate } from "./format-date.ts";

export type AcademicRow = {
  slug: string;
  name: string;
  place: string;
  /** Short facts shown on the row. A null value is shown as "Not verified". */
  facts: [label: string, value: string | null][];
  /** Longer recorded notes, also shown on the row. */
  notes: [label: string, value: string | null][];
  /** Ranking profiles the record links to, as provider and edition. No positions are recorded. */
  rankings: string[];
  verifiedOn: string;
};

type Selection = Pick<AcademicCatalog, "universities" | "programs">;

const counted = (count: number, one: string, many: string) =>
  count ? `${count} ${count === 1 ? one : many}` : "None listed here";

export function academicRows(catalogue: AcademicCatalog, kind: "universities" | "programs", selection: Selection): AcademicRow[] {
  const universities = new Map(catalogue.universities.map((item) => [item.slug, item]));
  if (kind === "universities") return selection.universities.map((item) => {
    const programs = catalogue.programs.filter((program) => program.universitySlug === item.slug);
    return {
      slug: item.slug, name: item.name, place: [item.city, destination(item.countryCode)].filter(Boolean).join(", "),
      facts: [
        ["Country", destination(item.countryCode)],
        ["City", item.city],
        ["Linked programmes", counted(programs.length, "programme", "programmes")],
        ["Linked scholarships", counted(item.scholarshipSlugs.length, "scholarship", "scholarships")],
        ["Disciplines", [...new Set(programs.map(({ discipline }) => discipline))].sort().join(", ") || "None listed here"],
      ],
      notes: [],
      rankings: [
        ...item.rankings.map(({ provider, edition }) => `${provider}, ${edition}`),
        ...(theWorldRanking(item.slug) ? [the2027.credit] : []),
      ],
      verifiedOn: formatDate(item.verifiedOn),
    };
  });
  return selection.programs.map((item) => {
    const university = universities.get(item.universitySlug);
    return {
      slug: item.slug, name: item.name,
      place: [university?.name, university?.city, university && destination(university.countryCode)].filter(Boolean).join(", "),
      facts: [
        ["Discipline", item.discipline],
        ["Degree", item.degree],
        ["Duration", item.durationMonths === null ? null : `${item.durationMonths} months`],
        ["Teaching language", item.language],
        ["University scholarships", counted(university?.scholarshipSlugs.length ?? 0, "linked", "linked")],
      ],
      notes: [["Tuition", item.tuitionNote], ["Deadline", item.deadlineNote], ["English requirement", item.englishRequirement]],
      rankings: [],
      verifiedOn: formatDate(item.verifiedOn),
    };
  });
}
