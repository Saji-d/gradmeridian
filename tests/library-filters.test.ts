import { describe, expect, it } from "vitest";
import { filterLibrary, libraryLabel, type LibraryEntry } from "../src/lib/library-filters";

const items: LibraryEntry[] = [
  { text: "Café listening drills", skills: ["listening"], type: "practice_exercises", access: "free" },
  { text: "Full mock", skills: ["listening", "reading"], type: "mock_exam", access: "freemium" },
  { text: "Reading lessons", skills: ["reading"], type: "lessons", access: "free" },
];
const find = (query: Record<string, string>) => filterLibrary(items, (item) => item, query);

describe("library filters", () => {
  it("searches word starts without accents and combines filters", () => {
    expect(find({ q: "cafe drill" }).items).toEqual([items[0]]);
    expect(find({ skill: "reading", access: "free" }).items).toEqual([items[2]]);
    expect(find({ skill: "writing" }).items).toEqual([]);
  });

  it("counts each option against the other active filters", () => {
    const { options } = find({ skill: "reading" });
    expect(options.skill).toEqual([{ value: "listening", count: 2 }, { value: "reading", count: 2 }]);
    expect(options.access).toEqual([{ value: "free", count: 1 }, { value: "freemium", count: 1 }]);
  });

  it("words recorded values plainly", () => {
    expect(libraryLabel("free_registration")).toBe("Free with registration");
    expect(libraryLabel("band_scores")).toBe("Band scores");
  });
});
