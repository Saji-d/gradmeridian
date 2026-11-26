import { describe, expect, it } from "vitest";
import type { Application, ApplicationsRecord } from "../src/features/applications/record";
import { applicationDeadlines, nextStudyDay, pendingDocuments, statusCounts } from "../src/features/dashboard/summary";
import { emptyStudy, type StudyRecord } from "../src/features/ielts/study-record";

function application(id: number, changes: Partial<Application>): Application {
  return { id: `00000000-0000-4000-8000-00000000000${id}`, name: `Application ${id}`, organization: "",
    status: "Interested", deadline: "", interview: "", notes: "", interviewNotes: "", tasks: [], required: [],
    history: [{ at: "2026-01-01T00:00:00.000Z", status: "Interested" }], ...changes };
}

const record: ApplicationsRecord = { version: 1, reminderDays: 7, documents: ["Passport"], applications: [
  application(1, { deadline: "2027-03-01", required: ["Passport", "Research proposal"] }),
  application(2, { deadline: "2027-01-01", required: ["Academic transcripts"] }),
  application(3, { deadline: "2026-01-01", status: "Submitted", required: ["Motivation letter"] }),
  application(4, { deadline: "2027-02-01", status: "Withdrawn", required: ["Curriculum vitae"] }),
  application(5, {}),
] };

describe("dashboard summary", () => {
  it("lists only deadlines of applications still to be sent, earliest first", () => {
    expect(applicationDeadlines(record).map(({ name }) => name)).toEqual(["Application 2", "Application 1"]);
  });

  it("counts only the statuses in use", () => {
    expect(statusCounts(record)).toEqual([
      { status: "Interested", count: 3 }, { status: "Submitted", count: 1 }, { status: "Withdrawn", count: 1 },
    ]);
  });

  it("lists unprepared documents of applications still to be sent", () => {
    expect(pendingDocuments(record)).toEqual(["Academic transcripts", "Research proposal"]);
  });

  it("finds the next unticked study day", () => {
    const study: StudyRecord = { ...emptyStudy,
      plan: { start: "2026-12-01", exam: "", weeks: 1, minutes: 30, days: 2, weakest: "writing", target: 7 } };
    expect(nextStudyDay(emptyStudy, "2026-12-01")).toBeNull();
    expect(nextStudyDay(study, "2026-11-01")).toMatchObject({ date: "2026-12-01", skill: "writing" });
    expect(nextStudyDay({ ...study, completed: ["2026-12-01"] }, "2026-12-01")).toMatchObject({ date: "2026-12-04" });
    expect(nextStudyDay(study, "2027-01-01")).toBe("finished");
  });
});
