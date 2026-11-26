import { beforeEach, expect, test, vi } from "vitest";
import type { Saved } from "../src/features/sync/actions";

// A pretend account: one stored bookmarks record that another device can change between saves.
const server = { record: null as unknown, revision: 0, fail: false };
vi.mock("../src/features/sync/actions", () => ({
  deviceKey: async () => null,
  loadRecords: async () => ({ state: "account", records: server.record
    ? { bookmarks: { record: server.record, revision: server.revision } } : {} }),
  saveRecord: async (_: string, record: unknown, revision: number): Promise<Saved> => {
    if (server.fail) return { state: "error" };
    if (revision !== server.revision) return { state: "conflict", stored: { record: server.record, revision: server.revision } };
    server.record = record;
    server.revision += 1;
    return { state: "saved", revision: server.revision };
  },
}));

type Bookmarks = { version: 1; scholarships: string[]; universities: string[]; programs: string[] };
const empty: Bookmarks = { version: 1, scholarships: [], universities: [], programs: [] };
const wanted = (slug: string) => (previous: Bookmarks) =>
  ({ ...previous, scholarships: [...previous.scholarships.filter((entry) => entry !== slug), slug] });

beforeEach(() => {
  Object.assign(server, { record: null, revision: 0, fail: false });
  vi.resetModules();
});

test("replays a change on a newer copy instead of overwriting it", async () => {
  const store = await import("../src/features/sync/store");
  await store.refresh();
  Object.assign(server, { record: { ...empty, scholarships: ["theirs", "both"] }, revision: 1 });
  expect(store.change("bookmarks", empty, wanted("both"))).toBe(true);
  store.change("bookmarks", empty, wanted("mine"));
  expect(await store.settled()).toBe(true);
  expect((server.record as Bookmarks).scholarships.sort()).toEqual(["both", "mine", "theirs"]);
});

test("keeps a failed change, reports it and sends it on retry", async () => {
  const store = await import("../src/features/sync/store");
  await store.refresh();
  server.fail = true;
  store.change("bookmarks", empty, wanted("later"));
  expect(await store.settled()).toBe(false);
  expect(store.failed()).toBe(true);
  expect(store.unsaved()).toBe(true);
  // Reloading from the account does not discard what is still waiting.
  await store.refresh();
  expect((store.entry("bookmarks").value as Bookmarks).scholarships).toEqual(["later"]);
  server.fail = false;
  store.retry();
  expect(await store.settled()).toBe(true);
  expect((server.record as Bookmarks).scholarships).toEqual(["later"]);
});

test("never replaces a saved record it cannot read", async () => {
  Object.assign(server, { record: { version: 99 }, revision: 4 });
  const store = await import("../src/features/sync/store");
  await store.refresh();
  expect(store.change("bookmarks", empty, wanted("x"))).toBe(false);
  expect(server.record).toEqual({ version: 99 });
});

test("offers a change for download when the newer copy leaves no room for it", async () => {
  const store = await import("../src/features/sync/store");
  await store.refresh();
  const full = Array.from({ length: 1000 }, (_, index) => `s-${index}`);
  Object.assign(server, { record: { ...empty, scholarships: full }, revision: 1 });
  store.change("bookmarks", empty, wanted("one-too-many"));
  await store.settled();
  expect(store.clashes()).toMatchObject([{ name: "bookmarks", value: { scholarships: ["one-too-many"] } }]);
  expect((server.record as Bookmarks).scholarships).toHaveLength(1000);
});

// Last: unmocking here also removes the shared mock above.
test("keeps a signed-in owner off browser storage when the table is missing", async () => {
  vi.doMock("../src/features/sync/actions", () => ({ deviceKey: async () => null, loadRecords: async () => ({ state: "unavailable" }), saveRecord: vi.fn() }));
  const store = await import("../src/features/sync/store");
  expect(await store.refresh()).toBe(false);
  expect(store.currentPhase()).toBe("unavailable");
  expect(store.change("bookmarks", empty, wanted("x"))).toBe(false);
  vi.doUnmock("../src/features/sync/actions");
});
