import { cache } from "react";
import { academics, scholarships } from "./catalog";
import { scholarshipCatalog } from "./scholarship-schema";
import { academicCatalog } from "./academic-schema";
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

function publicEndpoint(rpc: string) {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
  if (!SUPABASE_URL && !SUPABASE_PUBLISHABLE_KEY) return null;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) throw new Error("Incomplete catalogue database configuration.");

  if (!isPublishableKey(SUPABASE_PUBLISHABLE_KEY)) throw new Error("Use a Supabase publishable key or legacy anon key.");

  const url = new URL(`/rest/v1/rpc/${rpc}`, SUPABASE_URL);
  if (url.protocol !== "https:" && !(url.protocol === "http:" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) {
    throw new Error("Use HTTPS or a loopback Supabase instance.");
  }
  return { url, headers: { apikey: SUPABASE_PUBLISHABLE_KEY } };
}

export const getAcademics = cache(async () => {
  try {
    const endpoint = publicEndpoint("read_academic_catalog");
    if (!endpoint) return academics;
    const response = await fetch(endpoint.url, {
      headers: endpoint.headers, redirect: "error", signal: AbortSignal.timeout(5000),
      next: { revalidate: 300 },
    });
    if (!response.ok) return academics;
    return academicCatalog.parse((await response.json()) ?? academics);
  } catch {
    return academics;
  }
});

export const getScholarships = cache(async (query = "") => {
  try {
    const endpoint = publicEndpoint("read_scholarship_catalog");
    if (!endpoint) return { ...scholarships, usingSnapshot: false };
    const { url, headers } = endpoint;
    const terms = searchWords(query.slice(0, 120));
    if (terms.length) url.searchParams.set("search_terms", `{${terms.join(",")}}`);
    const response = await fetch(url, {
      headers,
      ...(terms.length ? { cache: "no-store" as const } : { next: { revalidate: 300 } }),
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) {
      const data = scholarshipCatalog.parse(await response.json());
      if (!terms.length || data.matchedSlugs) return { ...data, usingSnapshot: false };
    }
  } catch {
    // The reviewed snapshot keeps discovery available during a catalogue outage.
  }
  return { ...scholarships, usingSnapshot: true };
});
