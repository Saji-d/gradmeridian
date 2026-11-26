import { expect, test } from "vitest";
import { merge3 } from "../src/features/sync/merge3";

const row = (id: string, status: string, notes = "") => ({ id, status, notes });

test("applies offline edits, additions and removals on top of newer saved data", () => {
  const base = { list: [row("a", "new"), row("b", "new")], tags: ["x"] };
  const mine = { list: [row("a", "new", "my note"), row("c", "new")], tags: ["x", "mine"] };
  const theirs = { list: [row("a", "sent"), row("b", "new"), row("d", "new")], tags: ["x", "theirs"] };
  const { value, clashes } = merge3(base, mine, theirs);
  expect(clashes).toEqual([]);
  expect(value).toEqual({ list: [row("a", "sent", "my note"), row("d", "new"), row("c", "new")], tags: ["x", "theirs", "mine"] });
});

test("keeps the saved value and reports it when both changed the same thing", () => {
  const { value, clashes } = merge3({ draft: "start" }, { draft: "offline" }, { draft: "newer" });
  expect(value).toEqual({ draft: "newer" });
  expect(clashes).toEqual([".draft"]);
});

test("never undoes a saved edit or deletion, and reports the clash", () => {
  const base = [row("a", "new")];
  expect(merge3(base, [], [row("a", "sent")])).toMatchObject({ value: [row("a", "sent")], clashes: [".a"] });
  expect(merge3(base, [row("a", "new", "offline")], [])).toMatchObject({ value: [], clashes: [".a"] });
  expect(merge3({ recording: "old" }, { recording: "new" }, {})).toEqual({ value: {}, clashes: [".recording"] });
});
