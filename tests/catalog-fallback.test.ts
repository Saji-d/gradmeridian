import { afterEach, expect, test, vi } from "vitest";
import { scholarships } from "../src/lib/catalog";
import { getScholarships } from "../src/lib/scholarship-data";
import { searchScholarships } from "../src/lib/scholarship-search";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("a failed configured catalogue leaves the reviewed snapshot searchable", async () => {
  vi.stubEnv("SUPABASE_URL", "https://catalog.invalid");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_fixture");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 503 })));
  const catalogue = await getScholarships();
  expect(catalogue.usingSnapshot).toBe(true);
  const results = searchScholarships(catalogue.items, new URLSearchParams("q=daad"), new Date("2026-11-26T06:00:00Z"));
  expect(results.items.map(({ slug }) => slug)).toContain("daad-epos");
});

test("invalid catalogue credentials are never sent", async () => {
  vi.stubEnv("SUPABASE_URL", "https://catalog.invalid");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "fixture-invalid-secret");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  expect((await getScholarships()).usingSnapshot).toBe(true);
  expect(fetch).not.toHaveBeenCalled();
});

test("the pre-Phase-A no-argument RPC response remains searchable", async () => {
  vi.stubEnv("SUPABASE_URL", "https://catalog.invalid");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_fixture");
  const award = scholarships.items.find(({ slug }) => slug === "daad-epos")!;
  const { closesTime, timeZone, tentative, ...legacyCycle } = award.cycle!;
  const response = { verifiedOn: "2026-11-25", items: [{ ...award, cycle: legacyCycle }] };
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(response)));

  const catalogue = await getScholarships();
  expect(catalogue.usingSnapshot).toBe(false);
  expect(searchScholarships(catalogue.items, new URLSearchParams("q=daad"), new Date("2026-11-26T06:00:00Z"))
    .items.map(({ slug }) => slug)).toEqual(["daad-epos"]);
  expect([closesTime, timeZone, tentative]).toEqual([undefined, undefined, undefined]);
});
