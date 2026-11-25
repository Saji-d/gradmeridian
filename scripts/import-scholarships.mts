import { readFile } from "node:fs/promises";
import { scholarshipCatalog } from "../src/lib/scholarship-schema.ts";

import { scholarshipSearchText } from "../src/lib/scholarship-text.ts";

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY for this import process.");
}

const endpoint = new URL("/rest/v1/rpc/import_scholarship_catalog", SUPABASE_URL);
if (endpoint.protocol !== "https:" && !(endpoint.protocol === "http:" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname))) {
  throw new Error("Use HTTPS or a loopback Supabase instance.");
}

const seed = new URL("../data/seeds/scholarships.json", import.meta.url);
const payload = scholarshipCatalog.parse(JSON.parse(await readFile(seed, "utf8")));
if (!payload.items.length) throw new Error("The curated scholarship seed is empty.");
const countries = JSON.parse(await readFile(new URL("../data/seeds/countries.json", import.meta.url), "utf8"));
const searchDocuments = Object.fromEntries(payload.items.map((item) =>
  [item.slug, scholarshipSearchText(item, countries.items).join(" ")]));
const result = await fetch(endpoint, {
  method: "POST",
  headers: {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    ...(SUPABASE_SERVICE_ROLE_KEY.startsWith("eyJ") && { Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` }),
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ payload: { ...payload, searchDocuments } }),
  redirect: "error",
  signal: AbortSignal.timeout(30_000),
});
if (!result.ok) throw new Error(`Scholarship import failed (HTTP ${result.status}). Check migration and key permissions.`);
const imported = await result.json();
if (imported !== payload.items.length) throw new Error("Unexpected import count.");
console.log(`Published ${imported} scholarships.`);
