import { expect, test } from "vitest";
import { deadlineMonth, deadlinePassed, shortDeadline } from "../src/lib/deadline";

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

test("lists closed cycles after open ones whatever the sort", async () => {
  const { searchScholarships } = await import("../src/lib/scholarship-search");
  const seed = (await import("../data/seeds/scholarships.json")).default;
  const items = seed.items as unknown as Parameters<typeof searchScholarships>[0];
  const now = new Date("2026-11-26T00:00:00Z");
  for (const sort of ["name", "deadline", "recent"]) {
    const params = new URLSearchParams({ sort });
    const { pages } = searchScholarships(items, params, now);
    const closed = Array.from({ length: pages }, (_, index) => {
      params.set("page", String(index + 1));
      return searchScholarships(items, params, now).items;
    }).flat().map((item) => deadlinePassed(item.cycle, now));
    expect(closed).toEqual([...closed].sort((a, b) => Number(a) - Number(b)));
  }
});
