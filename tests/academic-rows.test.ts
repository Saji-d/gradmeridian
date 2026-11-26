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

  it("names ranking profiles by provider and edition only where recorded", () => {
    const rows = academicRows(academics, "universities", academics);
    academics.universities.forEach((item, index) => {
      expect(rows[index].rankings).toEqual(item.rankings.map(({ provider, edition }) => `${provider}, ${edition}`));
    });
    expect(rows.some(({ rankings }) => rankings.length === 0)).toBe(true);
  });
});
