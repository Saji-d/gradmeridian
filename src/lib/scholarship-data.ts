import { cache } from "react";
import { scholarships } from "./catalog";
import { scholarshipCatalog } from "./scholarship-schema";
import { searchWords } from "./scholarship-text";

function isPublishableKey(key: string) {
  if (key.startsWith("sb_publishable_")) return true;
  try {
    const parts = key.split(".");
    return parts.length === 3 && JSON.parse(Buffer.from(parts[1], "base64url").toString()).role === "anon";
  } catch {
    return false;
  }
}

export const getScholarships = cache(async (query = "") => {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
  if (!SUPABASE_URL && !SUPABASE_PUBLISHABLE_KEY) return scholarships;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) throw new Error("Incomplete scholarship database configuration.");

  if (!isPublishableKey(SUPABASE_PUBLISHABLE_KEY)) throw new Error("Use a Supabase publishable key or legacy anon key.");

  const url = new URL("/rest/v1/rpc/read_scholarship_catalog", SUPABASE_URL);
  if (url.protocol !== "https:" && !(url.protocol === "http:" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) {
    throw new Error("Use HTTPS or a loopback Supabase instance.");
  }
  const terms = searchWords(query.slice(0, 120));
  if (terms.length) url.searchParams.set("search_terms", `{${terms.join(",")}}`);
  const response = await fetch(url, {
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
    ...(terms.length ? { cache: "no-store" as const } : { next: { revalidate: 300 } }),
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`Scholarship data unavailable (HTTP ${response.status}).`);
  const data = scholarshipCatalog.parse(await response.json());
  if (terms.length && !data.matchedSlugs) throw new Error("Scholarship search results are unavailable.");
  return data;
});
