import { describe, expect, it } from "vitest";
import { academicCatalog, disciplines } from "../src/lib/academic-schema";
import { academics } from "../src/lib/catalog";
import { academicSelection } from "../src/lib/academic-discovery";

describe("academic catalogue", () => {
  it("keeps programme relationships valid and exposes the full taxonomy", () => {
    expect(disciplines).toHaveLength(24);
    expect(academicCatalog.safeParse(academics).success).toBe(true);
    expect(academicCatalog.safeParse({ ...academics, universities: [] }).success).toBe(false);
  });

  it.each(["link-only", "CC0-1.0"])("rejects rank values with a %s label", (license) => {
    const item = academics.universities.find(({ rankings }) => rankings.length)!;
    expect(academicCatalog.safeParse({
      ...academics, universities: academics.universities.map((university) => university === item
        ? { ...university, rankings: [{ ...item.rankings[0], license, rank: "1" }] } : university),
    }).success).toBe(false);
  });

  it("intersects programme search with country and discipline", () => {
    const query = { country: "GB", discipline: "Software Engineering", q: "Oxford" };
    expect(academicSelection(academics, "programs", query).programs.map(({ name }) => name)).toEqual(["Software Engineering"]);
    expect(academicSelection(academics, "programs", { ...query, country: "DE" }).programs).toEqual([]);
  });
});
