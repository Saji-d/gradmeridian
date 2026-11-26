import type { ApplicationsRecord } from "../applications/record";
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
  const local = recordSchemas[name].parse(browser);
  if (account === undefined || account === null) return local;
  const saved = recordSchemas[name].parse(account);
  if (name === "bookmarks") {
    const a = saved as { scholarships: string[]; universities: string[]; programs: string[] };
    const b = local as typeof a;
    return recordSchemas.bookmarks.parse({ version: 1, scholarships: union(a.scholarships, b.scholarships),
      universities: union(a.universities, b.universities), programs: union(a.programs, b.programs) });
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
