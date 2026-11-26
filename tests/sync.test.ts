import { expect, test } from "vitest";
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
