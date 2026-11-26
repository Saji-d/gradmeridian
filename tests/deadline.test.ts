import { describe, expect, test } from "vitest";
import { dueReminders, type Application } from "../src/features/applications/record";
import { academics, scholarships } from "../src/lib/catalog";
import { academicSelection } from "../src/lib/academic-discovery";
import { applicationWindow, countdown, deadlinePassed, describeDeadline } from "../src/lib/deadline";
import { dhakaDate, zonedInstant } from "../src/lib/format-date";
import { scholarshipCatalog, type Scholarship } from "../src/lib/scholarship-schema";

const cycle = (extra: Partial<NonNullable<Scholarship["cycle"]>>) => ({
  label: "Fixture", opens: "2026-10-01", closes: "2026-12-15", notes: "Fixture", academicYear: null,
  intake: null, confirmedClosed: false, ...extra,
});
const at = (value: string) => new Date(value);

describe("deadlines", () => {
  test("today is the Bangladesh calendar date", () => {
    expect(dhakaDate(at("2026-11-26T17:59:00Z"))).toBe("2026-11-26");
    expect(dhakaDate(at("2026-11-26T18:00:00Z"))).toBe("2026-11-27");
  });

  test("converts provider wall time, including daylight saving", () => {
    expect(zonedInstant("2026-12-15", "17:00", "Asia/Dubai").toISOString()).toBe("2026-12-15T13:00:00.000Z");
    expect(zonedInstant("2026-10-20", "16:00", "Europe/London").toISOString()).toBe("2026-10-20T15:00:00.000Z");
    expect(zonedInstant("2027-02-24", "14:59", "Europe/Stockholm").toISOString()).toBe("2027-02-24T13:59:00.000Z");
    expect(zonedInstant("2026-03-29", "03:30", "Europe/London").toISOString()).toBe("2026-03-29T02:30:00.000Z");
    expect(zonedInstant("2026-10-25", "02:30", "Europe/London").toISOString()).toBe("2026-10-25T02:30:00.000Z");
  });

  test("rejects daylight-saving gaps and repeated wall times in catalogue deadlines", () => {
    expect(() => zonedInstant("2026-03-29", "01:30", "Europe/London")).toThrow(RangeError);
    expect(() => zonedInstant("2026-10-25", "01:30", "Europe/London")).toThrow(RangeError);
    const item = {
      ...scholarships.items[0],
      cycle: {
        ...scholarships.items[0].cycle!,
        opens: null,
        closes: "2026-03-29",
        closesTime: "01:30",
        timeZone: "Europe/London",
      },
    };
    expect(scholarshipCatalog.safeParse({ ...scholarships, items: [item] }).success).toBe(false);
  });

  test("closes a timed deadline at its instant and shows both times", () => {
    const timed = cycle({ closesTime: "17:00", timeZone: "Asia/Dubai" });
    expect(deadlinePassed(timed, at("2026-12-15T12:59:00Z"))).toBe(false);
    expect(deadlinePassed(timed, at("2026-12-15T13:00:00Z"))).toBe(true);
    expect(countdown(timed, at("2026-12-15T05:00:00Z"))).toBe("Closes today");
    expect(describeDeadline(timed)).toMatch(/Dec 15, 2026, 7:00\sPM Dhaka time \(provider: Dec 15, 2026, 17:00 Asia\/Dubai\)/);
  });

  test("never invents a time for a date-only deadline", () => {
    const dated = cycle({});
    expect(describeDeadline(dated)).toBe("Dec 15, 2026 (provider’s date; no closing time recorded)");
    expect(applicationWindow({ cycle: dated }, at("2026-12-14T06:00:00Z"))).toBe("Within recorded dates");
    expect(countdown(dated, at("2026-12-14T06:00:00Z"))).toBe("1 day left");
    expect(applicationWindow({ cycle: dated }, at("2026-12-15T06:00:00Z"))).toBe("Closing date reached, check the time");
    expect(countdown(dated, at("2026-12-16T06:00:00Z"))).toMatch(/passed in Bangladesh/);
    expect(deadlinePassed(dated, at("2026-12-16T11:59:00Z"))).toBe(false);
    expect(deadlinePassed(dated, at("2026-12-16T12:00:00Z"))).toBe(true);
    expect(deadlinePassed(cycle({ timeZone: "Europe/Zurich" }), at("2026-12-15T23:00:00Z"))).toBe(true);
  });

  test("labels tentative and scheduled windows", () => {
    expect(applicationWindow({ cycle: cycle({ tentative: true }) }, at("2026-11-26T06:00:00Z"))).toBe("Tentative dates");
    expect(applicationWindow({ cycle: cycle({ opens: "2026-12-01" }) }, at("2026-11-26T06:00:00Z"))).toBe("Scheduled");
  });
});

test("reminders keep unfinished past tasks and deadlines", () => {
  const application: Application = {
    id: "10dac9a5-b478-45ad-bf43-6b855dadd706", name: "Fixture", organization: "", status: "Interested",
    deadline: "2026-11-20", interview: "2026-11-19", notes: "", interviewNotes: "", required: [],
    history: [{ at: "2026-11-01T00:00:00.000Z", status: "Interested" }],
    tasks: [{ id: "20dac9a5-b478-45ad-bf43-6b855dadd706", title: "Late task", due: "2026-11-21", done: false }],
  };
  expect(dueReminders([application], "2026-11-26", "2026-12-03").map(({ date }) => date)).toEqual(["2026-11-20", "2026-11-21"]);
  expect(dueReminders([{ ...application, status: "Submitted" }], "2026-11-26", "2026-12-03").map(({ date }) => date)).toEqual(["2026-11-21"]);
  expect(dueReminders([{ ...application, status: "Withdrawn" }], "2026-11-26", "2026-12-03")).toEqual([]);
});

test("academic search ignores accents and word order and reads disciplines", () => {
  const search = (q: string, kind: "universities" | "programs" = "programs") => academicSelection(academics, kind, { q })[kind];
  expect(search("cybersecurity").length).toBeGreaterThanOrEqual(3);
  expect(search("Jyvaskyla", "universities")).toHaveLength(1);
  expect(search("Lulea", "universities")).toHaveLength(1);
  expect(search("machine aalto").length).toBeGreaterThan(0);
});
