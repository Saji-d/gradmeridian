import { expect, test } from "vitest";
import { emptyStudy, schedule, studySchema } from "../src/features/ielts/study-record";

test("study days are spaced within each week and end before the exam", () => {
  const weeks = schedule({ start: "2026-12-28", exam: "2027-01-06", weeks: 4,
    days: 3, minutes: 30, target: 7, weakest: "speaking" });
  expect(weeks.flat().map(({ date }) => date)).toEqual(["2026-12-28", "2026-12-30", "2027-01-01", "2027-01-04"]);
  expect(weeks[0][0].skill).toBe("speaking");
});

test("rejects unexpected recording payloads and impossible practice counts", () => {
  expect(studySchema.safeParse({ ...emptyStudy, recording: "data:text/html;base64,AAAA" }).success).toBe(false);
  expect(studySchema.safeParse({ ...emptyStudy, sessions: [{
    id: "10dac9a5-b478-45ad-bf43-6b855dadd706", date: "2026-11-26", skill: "reading",
    minutes: 20, kind: "practice", correct: 4, total: 3, notes: "",
  }] }).success).toBe(false);
});
