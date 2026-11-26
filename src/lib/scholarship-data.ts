import { cache } from "react";
import { academics, scholarships } from "./catalog";
import { scholarshipCatalog } from "./scholarship-schema";
import { academicCatalog } from "./academic-schema";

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

// One cached copy of each catalogue serves lists, search and detail pages alike.
async function readCatalog(rpc: string) {
  const endpoint = publicEndpoint(rpc);
  if (!endpoint) return null;
  const response = await fetch(endpoint.url, {
    headers: endpoint.headers, redirect: "error", signal: AbortSignal.timeout(5000),
    next: { revalidate: 300 },
  });
  if (!response.ok) throw new Error("Catalogue request failed.");
  const data: unknown = await response.json();
  if (data === null) throw new Error("Catalogue is unpublished.");
  return data;
}

export const getAcademics = cache(async () => {
  try {
    const data = await readCatalog("read_academic_catalog");
    return { ...(data === null ? academics : academicCatalog.parse(data)), usingSnapshot: false };
  } catch {
    return { ...academics, usingSnapshot: true };
  }
});

export const getScholarships = cache(async () => {
  try {
    const data = await readCatalog("read_scholarship_catalog");
    return { ...(data === null ? scholarships : scholarshipCatalog.parse(data)), usingSnapshot: false };
  } catch {
    // The reviewed snapshot keeps discovery available during a catalogue outage.
    return { ...scholarships, usingSnapshot: true };
  }
});
