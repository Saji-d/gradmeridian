import { describe, expect, it } from "vitest";
import { intakeAnnouncements, preparationSchema, preparationWindow } from "../src/lib/intake-preparation";
import { unreadIntakeAnnouncements } from "../src/lib/intake-notifications";
import { searchScholarships } from "../src/lib/scholarship-search";
import { scholarships } from "../src/lib/catalog";
import { mergeRecords } from "../src/features/sync/merge";
import { merge3 } from "../src/features/sync/merge3";
import { bookmarkSchema } from "../src/features/sync/records";

const source = "https://university.example/scholarship";
const historical = { id: "autumn-2027", intake: "Autumn 2027", opens: "2026-09-08", closes: "2026-10-20", source, reviewedOn: "2026-11-28" };
const estimate = { window: "September to October 2027", basis: "Previous cycle", source };
const current = { ...historical, id: "autumn-2028", intake: "Autumn 2028", opens: "2027-09-07", closes: null,
  reviewedOn: "2027-09-01", intakeYear: 2028, announcement: true as const };
const entry = { slug: "test-award", cycles: [historical, current], estimate };

describe("intake preparation", () => {
  it("labels estimates independently and requires a reviewed announcement for 2028", () => {
    expect(preparationWindow({ ...entry, cycles: [historical] }).status).toBe("tentative");
    expect(preparationWindow({ ...entry, cycles: [{ ...current, intakeYear: 2027 }] }).status).toBe("tentative");
    expect(preparationWindow(entry)).toEqual({ status: "confirmed", cycles: [current] });
    expect(preparationSchema.safeParse([{ ...entry, cycles: [{ ...current, opens: null }] }]).success).toBe(false);
    expect(preparationSchema.safeParse([{ ...entry, cycles: [{ ...current, intakeYear: undefined }] }]).success).toBe(false);
  });

  it("includes closed awards through the normal catalogue filter", () => {
    const result = searchScholarships(scholarships.items, new URLSearchParams({ prepare: "2028", q: "chevening" }), new Date("2026-11-28"));
    expect(result.items.map(({ slug }) => slug)).toEqual(["chevening-bangladesh"]);
  });

  it("notifies only the matching bookmark library and only once per cycle", () => {
    const announcements = intakeAnnouncements([entry]);
    expect(announcements.map(({ id }) => id)).toEqual(["test-award:autumn-2028"]);
    expect(unreadIntakeAnnouncements(announcements, [], [])).toEqual([]);
    expect(unreadIntakeAnnouncements(announcements, [entry.slug], [])).toEqual(announcements);
    expect(unreadIntakeAnnouncements(announcements, [entry.slug], [announcements[0].id])).toEqual([]);
    const corrected = intakeAnnouncements([{ ...entry, cycles: [{ ...current, closes: "2027-11-01" }] }]);
    expect(unreadIntakeAnnouncements(corrected, [entry.slug], [announcements[0].id])).toEqual([]);
    const later = intakeAnnouncements([{ ...entry, cycles: [{ ...current, id: "spring-2028", intake: "Spring 2028" }] }]);
    expect(unreadIntakeAnnouncements(later, [entry.slug], [announcements[0].id])).toEqual(later);
  });

  it("keeps legacy bookmark backups valid and retains separate reads on import and recovery", () => {
    const legacy = { version: 1, scholarships: [entry.slug], universities: [], programs: [] };
    const account = { ...legacy, readIntakes: ["test-award:autumn-2028"] };
    const browser = { ...legacy, readIntakes: ["other-award:autumn-2028"] };
    expect(bookmarkSchema.parse(legacy)).toEqual(legacy);
    expect(bookmarkSchema.parse(mergeRecords("bookmarks", account, browser)).readIntakes)
      .toEqual([...account.readIntakes, ...browser.readIntakes]);
    expect(merge3(legacy, browser, account).value).toEqual({ ...account, readIntakes: [...account.readIntakes, ...browser.readIntakes] });
  });
});
