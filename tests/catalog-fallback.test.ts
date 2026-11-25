import { afterEach, expect, test, vi } from "vitest";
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
  const catalogue = await getScholarships("daad");
  expect(catalogue.usingSnapshot).toBe(true);
  const results = searchScholarships(catalogue.items, new URLSearchParams("q=daad"), "2026-11-26", catalogue.matchedSlugs);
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
