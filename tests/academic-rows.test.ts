import { describe, expect, it } from "vitest";
import { academics } from "../src/lib/catalog";
import { academicRows } from "../src/lib/academic-rows";

describe("academic rows", () => {
  it("keeps unknown programme values unknown and never words them as free", () => {
    const rows = academicRows(academics, "programs", academics);
    expect(rows).toHaveLength(academics.programs.length);
    const unknown = academics.programs.findIndex(({ deadlineNote }) => deadlineNote === null);
    expect(rows[unknown].notes.find(([label]) => label === "Deadline")![1]).toBeNull();
    for (const { facts } of rows) for (const [, value] of facts) expect(value).not.toBe("0");
  });

  it("names recorded ranking profiles and attributed THE coverage", () => {
    const rows = academicRows(academics, "universities", academics);
    const credit = "Times Higher Education World University Rankings 2027";
    academics.universities.forEach((item, index) => {
      expect(rows[index].rankings.filter((label) => label !== credit)).toEqual(item.rankings.map(({ provider, edition }) => `${provider}, ${edition}`));
    });
    expect(rows.filter(({ rankings }) => rankings.includes(credit))).toHaveLength(22);
    expect(rows.find(({ slug }) => slug === "university-of-toronto")?.rankings).toContain(credit);
    expect(rows.find(({ slug }) => slug === "dalarna-university")?.rankings).toEqual(["QS, Sustainability 2026"]);
    expect(rows.find(({ slug }) => slug === "university-of-skovde")?.rankings).toEqual([]);
  });
});
