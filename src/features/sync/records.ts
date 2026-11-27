import { z } from "zod";
import { emptyPlanner, plannerSchema, plannerStorageKey } from "../planner/record";
import { applicationsSchema, emptyApplications } from "../applications/record";
import { emptyStudy, studySchema } from "../ielts/study-record";

const slug = z.string().max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const list = z.array(slug).max(1000);
export const bookmarkSchema = z.object({ version: z.literal(1), scholarships: list, universities: list, programs: list,
  readIntakes: z.array(z.string().max(361).regex(/^[a-z0-9-]+:[a-z0-9-]+$/)).max(10000).optional(),
});

export const recordSchemas = { applications: applicationsSchema, bookmarks: bookmarkSchema, ielts: studySchema, planner: plannerSchema };
export type RecordName = keyof typeof recordSchemas;
export const recordNames = Object.keys(recordSchemas) as RecordName[];

export const emptyRecords: Record<RecordName, unknown> = {
  applications: emptyApplications, bookmarks: { version: 1, scholarships: [], universities: [], programs: [] }, ielts: emptyStudy, planner: emptyPlanner,
};

/** The browser storage key each account record replaces. */
export const storageNames: Record<RecordName, string> = {
  applications: "gradmeridian-applications-v1",
  bookmarks: "gradmeridian-bookmarks-v1",
  ielts: "gradmeridian-ielts-v1",
  planner: plannerStorageKey,
};

export const recordName = (storageKey: string) => recordNames.find((name) => storageNames[name] === storageKey);

export type Stored = { record: unknown; revision: number };
