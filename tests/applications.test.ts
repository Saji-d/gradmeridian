import { expect, test } from "vitest";
import { applicationCsv, applicationIcs } from "../src/features/applications/exports";
import { applicationSchema, type Application } from "../src/features/applications/record";

const application: Application = {
  id: "10dac9a5-b478-45ad-bf43-6b855dadd706", name: "=SUM(1,2)", organization: 'A "quoted" school',
  deadline: "2026-12-31", interview: "", status: "Shortlisted", notes: "", interviewNotes: "", tasks: [],
  required: [], history: [{ at: "2026-11-26T12:00:00.000Z", status: "Shortlisted" }],
};

test("neutralizes spreadsheet formulas and escapes CSV cells", () => {
  expect(applicationCsv([application])).toContain(`"'=SUM(1,2)","A ""quoted"" school"`);
});

test("escapes calendar text and preserves UTF-8 boundaries when folding", () => {
  const name = "é".repeat(60) + ", interview; special";
  const ics = applicationIcs([{ ...application, name }], new Date("2026-11-26T12:00:00.000Z"));
  expect(ics).toContain("DTSTART;VALUE=DATE:20261231");
  expect(ics.replaceAll("\r\n ", "")).toContain(`SUMMARY:Application deadline: ${"é".repeat(60)}\\, interview\\; special`);
  expect(ics.split("\r\n").every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);
  expect(applicationSchema.safeParse({ ...application, deadline: "2026-02-30" }).success).toBe(false);
});
