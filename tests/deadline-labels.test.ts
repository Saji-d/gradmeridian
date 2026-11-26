import { expect, test } from "vitest";
import { deadlineMonth, shortDeadline } from "../src/lib/deadline";

const cycle = { label: "Fictional", opens: null, notes: "", academicYear: null, intake: null, confirmedClosed: false };

test("gives a date-only deadline no time and a timed one in Dhaka", () => {
  expect(shortDeadline({ ...cycle, closes: "2027-01-31" })).toBe("Jan 31, 2027, time not published");
  expect(shortDeadline({ ...cycle, closes: "2027-01-31", closesTime: "23:00", timeZone: "Europe/Zurich" })).toContain("Feb 1, 2027");
});

test("files a deadline under its Dhaka month until it passes", () => {
  const timed = { ...cycle, closes: "2027-01-31", closesTime: "23:00", timeZone: "Europe/Zurich" };
  expect(deadlineMonth(timed, new Date("2027-01-01T00:00:00Z"))).toBe("2027-02");
  expect(deadlineMonth(timed, new Date("2027-03-01T00:00:00Z"))).toBeNull();
  expect(deadlineMonth({ ...cycle, closes: null }, new Date("2027-01-01T00:00:00Z"))).toBeNull();
});
