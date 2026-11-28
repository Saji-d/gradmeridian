import { cache } from "react";
import { academics, scholarships } from "./catalog";
import { scholarshipCatalog } from "./scholarship-schema";
import { academicCatalog } from "./academic-schema";
import { withLeidenRankingProfiles } from "./leiden-ranking";
import { supabaseEndpoint } from "./supabase";

// One cached copy of each catalogue serves lists, search and detail pages alike.
async function readCatalog(rpc: string) {
  const endpoint = supabaseEndpoint(`/rest/v1/rpc/${rpc}`);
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
    return { ...withLeidenRankingProfiles(data === null ? academics : academicCatalog.parse(data)), usingSnapshot: false };
  } catch {
    return { ...withLeidenRankingProfiles(academics), usingSnapshot: true };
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
