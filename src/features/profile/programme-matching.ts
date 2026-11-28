import type { AcademicCatalog } from "@/lib/academic-schema";
import { interleavePriorityDestinations } from "./destination-priority";
import type { Preferences, Profile } from "./profile";

export type Programme = AcademicCatalog["programs"][number];

const priority = new Set([
  "Artificial Intelligence", "AI Engineering", "Data Science", "Machine Learning",
  "Software Engineering", "Information Systems",
]);
const related = new Set([
  "Computer Science", "Data Engineering", "Information Technology", "Cloud Computing", "Cybersecurity",
]);

// These programmes have a more precise personal relevance label than the public catalogue filter.
const reviewed: Record<string, string | null> = {
  "eth-zurich-electrical-engineering-and-information-technology": null,
  "aalto-university-information-networks": "Information Systems",
  "chalmers-university-of-technology-computing-systems": "Cloud Computing",
};

export function programmeDiscipline(programme: Programme) {
  if (Object.hasOwn(reviewed, programme.slug)) return reviewed[programme.slug];
  if (/^computer science and engineering$/i.test(programme.name)) return "Computer Science";
  if (/artificial intelligence engineering|ai-native software/i.test(programme.name)) return "AI Engineering";
  if (programme.discipline === "Computer Vision" || programme.discipline === "Natural Language Processing") return "Artificial Intelligence";
  if (priority.has(programme.discipline) || related.has(programme.discipline)) return programme.discipline;
  return null;
}

export function rankedProgrammes(catalogue: AcademicCatalog, profile: Profile, preferences: Preferences) {
  const universities = new Map(catalogue.universities.map((university) => [university.slug, university]));
  const interests = new Set([profile.academicDiscipline, profile.preferredSpecialisation, ...(profile.preferredDisciplines ?? [])]
    .filter((field): field is string => Boolean(field)).map((field) => field.trim().toLowerCase()
      .replace(/^(cse|computer science (?:and|&) engineering)$/, "computer science")
      .replace(/^information system$/, "information systems")));
  const items = catalogue.programs.flatMap((programme) => {
    const discipline = programmeDiscipline(programme);
    const university = universities.get(programme.universitySlug);
    if (!discipline || !university || preferences.excludedCountries.includes(university.countryCode) ||
      (preferences.includedCountries.length && !preferences.includedCountries.includes(university.countryCode))) return [];
    const preferred = interests.has(discipline.toLowerCase());
    const country = preferences.prioritizedCountries.indexOf(university.countryCode);
    return [{ programme, discipline, university, preferred, priority: priority.has(discipline),
      country: country < 0 ? preferences.prioritizedCountries.length : country }];
  });
  const compareFit = (a: typeof items[number], b: typeof items[number]) =>
    Number(b.priority) - Number(a.priority) || Number(b.preferred) - Number(a.preferred);
  const compare = (a: typeof items[number], b: typeof items[number]) => compareFit(a, b) || a.country - b.country;
  items.sort((a, b) => compare(a, b) || a.programme.name.localeCompare(b.programme.name) ||
    a.programme.slug.localeCompare(b.programme.slug));
  return interleavePriorityDestinations(items, ({ university }) => university.countryCode,
    ({ priority, preferred, country }) => `${priority}:${preferred}:${country}`, compare);
}

export function compareIelts(requirement: string | null, profile: Profile) {
  // Only compare a published 0–9 overall and common per-component threshold in this format.
  const bands = requirement?.match(/IELTS Academic ([5-9](?:\.\d)?) overall with at least ([5-9](?:\.\d)?) in each (?:section|component)/i);
  if (!bands) return null;
  const scores = [profile.ieltsOverall, profile.ieltsListening, profile.ieltsReading, profile.ieltsWriting, profile.ieltsSpeaking];
  if (scores.some((score) => score == null)) return { state: "missing", reason: "Add your overall and four section scores." };
  const meets = scores.every((score, index) => score! >= Number(bands[index === 0 ? 1 : 2]));
  return meets
    ? { state: "satisfied for reference", reason: "Your recorded bands meet this reference threshold. Verify test type, validity and 2028 acceptance." }
    : { state: "missing", reason: "At least one recorded band falls below this reference threshold. Prepare for a retake or check alternative evidence." };
}

export function compareAcademicGrade(programme: Programme, profile: Profile) {
  const graz = programme.universitySlug === "tu-graz" &&
    programme.academicRequirement?.includes("Bangladesh bachelor’s-only route");
  const mcgill = programme.slug === "mcgill-university-computer-science-thesis";
  if (!graz && !mcgill) return null;
  if (graz && profile.allDegreesCompletedInBangladesh !== "yes") {
    return { state: "unknown", reason: "Confirm where you completed your degree before using this Bangladesh credential reference." };
  }
  if (profile.cgpa == null || profile.gradingScale == null) {
    return { state: "missing", reason: "Record your bachelor’s CGPA and its original grading scale." };
  }
  if (profile.gradingScale !== 4) {
    return { state: "unknown", reason: "Ask the provider how it evaluates your original grading scale." };
  }
  const threshold = graz ? 3.75 : 3.2;
  if (profile.cgpa >= threshold) {
    return { state: "satisfied for reference", reason: "Your recorded grade reaches the published reference. Verify credit, degree and 2028 conditions separately." };
  }
  return { state: "missing for reference", reason: graz
    ? "Your recorded grade is below the published threshold. Confirm which credential route applies with admissions."
    : "Your recorded grade is below the usual published threshold. Ask admissions about its coursework exception." };
}
