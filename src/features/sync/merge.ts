import { blankScenario, plannerSchema, plannerSlots, type PlannerRecord } from "../planner/record";
import { browserApplicationsSchema, type ApplicationsRecord } from "../applications/record";
import type { StudyRecord } from "../ielts/study-record";
import { recordSchemas, type RecordName } from "./records";

const union = <T>(first: T[], second: T[]) => [...new Set([...first, ...second])];
const byId = <T extends { id: string }>(account: T[], browser: T[]) =>
  [...account, ...browser.filter(({ id }) => !account.some((row) => row.id === id))];

/**
 * Adds what this browser holds to the account copy. Where both hold a different value, the account's stays.
 * Throws when the combined record exceeds its limits, so nothing is dropped silently.
 */
export function mergeRecords(name: RecordName, account: unknown, browser: unknown): unknown {
  const local = name === "applications" ? browserApplicationsSchema.parse(browser) : recordSchemas[name].parse(browser);
  if (account === undefined || account === null) return local;
  const saved = recordSchemas[name].parse(account);
  if (name === "planner") {
    const a = saved as PlannerRecord;
    const b = local as PlannerRecord;
    const merged = { ...a };
    for (const slot of plannerSlots) {
      if (canonical(a[slot]) === canonical(blankScenario())) merged[slot] = b[slot];
    }
    return merged;
  }
  if (name === "bookmarks") {
    const a = recordSchemas.bookmarks.parse(saved);
    const b = recordSchemas.bookmarks.parse(local);
    const readIntakes = union(a.readIntakes ?? [], b.readIntakes ?? []);
    return recordSchemas.bookmarks.parse({ version: 1, scholarships: union(a.scholarships, b.scholarships),
      universities: union(a.universities, b.universities), programs: union(a.programs, b.programs),
      ...(readIntakes.length ? { readIntakes } : {}) });
  }
  if (name === "applications") {
    const a = saved as ApplicationsRecord;
    const b = local as ApplicationsRecord;
    return recordSchemas.applications.parse({ ...a, applications: byId(a.applications, b.applications),
      documents: union(a.documents, b.documents) });
  }
  const a = saved as StudyRecord;
  const b = local as StudyRecord;
  return recordSchemas.ielts.parse({
    ...a,
    plan: a.plan ?? b.plan,
    completed: union(a.completed, b.completed),
    sessions: byId(a.sessions, b.sessions),
    drafts: { task1: a.drafts.task1 || b.drafts.task1, task2: a.drafts.task2 || b.drafts.task2 },
    recording: a.recording ?? b.recording,
  });
}

const canonical = (value: unknown): string => JSON.stringify(value, (_, entry) =>
  entry && typeof entry === "object" && !Array.isArray(entry)
    ? Object.fromEntries(Object.entries(entry).sort(([a], [b]) => a.localeCompare(b))) : entry);

const differing = <T extends { id: string }>(account: T[], browser: T[]) => browser.filter((row) => {
  const held = account.find(({ id }) => id === row.id);
  return held && canonical(held) !== canonical(row);
}).length;

/** What the browser holds that the account's merged copy does not, in words for the owner. */
export function differences(name: RecordName, merged: unknown, browser: unknown): string[] {
  const local = name === "applications" ? browserApplicationsSchema.parse(browser) : recordSchemas[name].parse(browser);
  const found: string[] = [];
  if (name === "applications") {
    const a = recordSchemas.applications.parse(merged);
    const b = local as ApplicationsRecord;
    if (differing(a.applications, b.applications)) found.push("a different version of an application");
    if (a.reminderDays !== b.reminderDays) found.push("a different reminder setting");
  } else if (name === "planner") {
    const a = plannerSchema.parse(merged);
    const b = local as PlannerRecord;
    for (const [index, slot] of plannerSlots.entries()) {
      if (canonical(b[slot]) !== canonical(blankScenario()) && canonical(a[slot]) !== canonical(b[slot])) {
        found.push(`a different version of Plan ${index + 1}`);
      }
    }
  } else if (name === "ielts") {
    const a = recordSchemas.ielts.parse(merged);
    const b = local as StudyRecord;
    for (const task of ["task1", "task2"] as const) {
      if (b.drafts[task] && a.drafts[task] !== b.drafts[task]) found.push(`a different writing draft for ${task === "task1" ? "Task 1" : "Task 2"}`);
    }
    if (b.plan && canonical(a.plan) !== canonical(b.plan)) found.push("a different study plan");
    if (b.recording && a.recording !== b.recording) found.push("a different speaking recording");
    if (differing(a.sessions, b.sessions)) found.push("a different version of a practice session");
  }
  return found;
}
