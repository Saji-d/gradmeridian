import { describe, expect, it } from "vitest";
import { academics, scholarships } from "../src/lib/catalog";
import { compareAcademicGrade, compareIelts, programmeDiscipline, rankedProgrammes } from "../src/features/profile/programme-matching";
import { preferencesSchema } from "../src/features/profile/profile";

describe("personal programme matching", () => {
  it("ranks related programmes ahead according to field preferences and respects destination exclusions", () => {
    const picks = rankedProgrammes(academics, { preferredDisciplines: ["Information Systems"] },
      preferencesSchema.parse({ excludedCountries: ["SE"] }));
    expect(picks[0]).toMatchObject({ preferred: true, discipline: "Information Systems", priority: true });
    expect(picks.every(({ university }) => university.countryCode !== "SE")).toBe(true);
    expect(picks.some(({ programme }) => programme.discipline === "Robotics")).toBe(false);
    expect(academics.programs.some((programme) => programmeDiscipline(programme) === null)).toBe(true);
  });

  it("requires all IELTS sections and compares references without confirming eligibility", () => {
    const reference = "IELTS Academic 6.5 overall with at least 5.5 in each section is one route.";
    const profile = { ieltsOverall: 6.5, ieltsListening: 7, ieltsReading: 6.5, ieltsWriting: 6 };
    expect(compareIelts(reference, profile)?.state).toBe("missing");
    expect(compareIelts(reference, { ...profile, ieltsSpeaking: 5 })?.state).toBe("missing");
    expect(compareIelts(reference, { ...profile, ieltsSpeaking: 5.5 })?.state).toBe("satisfied for reference");
    expect(compareIelts("IELTS accepted.", profile)).toBeNull();
  });

  it("scopes grade comparisons to the published route and original scale", () => {
    const graz = academics.programs.find(({ slug }) => slug === "tu-graz-computer-science")!;
    expect(compareAcademicGrade(graz, { nationality: "BD", cgpa: 3.8, gradingScale: 4 })?.state).toBe("unknown");
    expect(compareAcademicGrade(graz, { allDegreesCompletedInBangladesh: "yes", cgpa: 3.8, gradingScale: 5 })?.state).toBe("unknown");
    expect(compareAcademicGrade(graz, { allDegreesCompletedInBangladesh: "yes", cgpa: 3.7, gradingScale: 4 })?.state).toBe("missing for reference");
    expect(compareAcademicGrade(graz, { allDegreesCompletedInBangladesh: "yes", cgpa: 3.75, gradingScale: 4 })?.state).toBe("satisfied for reference");
  });

  it("has a recorded official source for every programme-level scholarship link", () => {
    const awards = new Map(scholarships.items.map((award) => [award.slug, award]));
    for (const programme of academics.programs) {
      for (const slug of programme.scholarshipSlugs ?? []) {
        expect(programme.sources.map(({ url }) => url)).toContain(awards.get(slug)?.officialUrl);
      }
    }
  });
});
