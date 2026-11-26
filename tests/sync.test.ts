import { expect, test } from "vitest";
import { emptyPlanner, mergePlannerRecovery } from "../src/features/planner/record";
import { differences, mergeRecords } from "../src/features/sync/merge";

const study = { version: 1, completed: [], sessions: [], drafts: { task1: "", task2: "" } };
const id = (digit: number) => `0000000${digit}-0000-4000-8000-000000000000`;
const session = (digit: number, notes: string) =>
  ({ id: id(digit), date: "2026-11-01", skill: "reading", minutes: 30, kind: "practice", notes });

test("adds what the browser holds without replacing what the account holds", () => {
  expect(mergeRecords("bookmarks", { version: 1, scholarships: ["a"], universities: [], programs: [] },
    { version: 1, scholarships: ["a", "b"], universities: ["c"], programs: [] }))
    .toEqual({ version: 1, scholarships: ["a", "b"], universities: ["c"], programs: [] });
  expect(mergeRecords("ielts",
    { ...study, sessions: [session(1, "account")], drafts: { task1: "account draft", task2: "" } },
    { ...study, sessions: [session(1, "browser"), session(2, "browser")], drafts: { task1: "browser draft", task2: "second" } }))
    .toMatchObject({ sessions: [{ notes: "account" }, { notes: "browser" }], drafts: { task1: "account draft", task2: "second" } });
});

test("takes the browser copy when the account is empty and rejects an invalid one", () => {
  expect(mergeRecords("ielts", undefined, study)).toEqual(study);
  expect(() => mergeRecords("applications", undefined, { version: 9 })).toThrow();
});

test("names whatever the browser holds that the account did not take", () => {
  const account = { ...study, drafts: { task1: "account draft", task2: "" } };
  const browser = { ...study, drafts: { task1: "browser draft", task2: "second" } };
  expect(differences("ielts", mergeRecords("ielts", account, browser), browser)).toEqual(["a different writing draft for Task 1"]);
  expect(differences("ielts", mergeRecords("ielts", undefined, browser), browser)).toEqual([]);
});

test("imports an empty planner slot and reports a differing occupied slot", () => {
  const account = { first: { ...emptyPlanner.first, awardSlug: "account-award" }, second: emptyPlanner.second };
  const browser = { first: { ...emptyPlanner.first, awardSlug: "browser-award" },
    second: { ...emptyPlanner.second, awardSlug: "other-award" } };
  const merged = mergeRecords("planner", account, browser);
  expect(merged).toEqual({ first: account.first, second: browser.second });
  expect(differences("planner", merged, browser)).toEqual(["a different version of Plan 1"]);
});

test("keeps edits scoped to their scholarship when recovering planner changes", () => {
  const base = { ...emptyPlanner, first: { ...emptyPlanner.first, awardSlug: "original-award" } };
  const mine = { ...base, first: { ...base.first, months: "12" }, second: { ...base.second, months: "24" } };
  const theirs = { ...base, first: { ...base.first, awardSlug: "new-award" } };
  expect(mergePlannerRecovery(base, mine, theirs))
    .toEqual({ value: { first: theirs.first, second: mine.second }, clashes: ["first"] });
});
