import { readFile } from "node:fs/promises";
import { academicCatalog } from "../src/lib/academic-schema.ts";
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

async function seed(name: string) {
  return JSON.parse(await readFile(new URL(`../data/seeds/${name}.json`, import.meta.url), "utf8"));
}

async function publish(rpc: string, payload: unknown) {
  const result = await fetch(new URL(rpc, endpoint), {
    method: "POST",
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY!,
      ...(SUPABASE_SERVICE_ROLE_KEY!.startsWith("eyJ") && { Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` }),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ payload }),
    redirect: "error",
    signal: AbortSignal.timeout(30_000),
  });
  if (!result.ok) throw new Error(`${rpc} failed (HTTP ${result.status}). Check migration and key permissions.`);
  return result.json();
}

const [scholarships, countries, universities, programs] = await Promise.all(
  ["scholarships", "countries", "universities", "programs"].map(seed),
);
const payload = scholarshipCatalog.parse(scholarships);
const academics = academicCatalog.parse({ verifiedOn: universities.verifiedOn, universities: universities.items, programs: programs.items });
if (!payload.items.length || !academics.universities.length || !academics.programs.length) {
  throw new Error("The curated seeds must be non-empty.");
}
const awardSlugs = new Set(payload.items.map(({ slug }) => slug));
if ([...academics.universities, ...academics.programs].some((item) =>
  item.scholarshipSlugs?.some((slug) => !awardSlugs.has(slug)))) {
  throw new Error("Unknown academic scholarship link.");
}
const searchDocuments = Object.fromEntries(payload.items.map((item) =>
  [item.slug, scholarshipSearchText(item, countries.items).join(" ")]));
const imported = await publish("import_scholarship_catalog", { ...payload, searchDocuments });
if (imported !== payload.items.length) throw new Error("Unexpected scholarship import count.");
console.log(`Published ${imported} scholarships.`);
const academicCounts = await publish("import_academic_catalog", academics);
if (academicCounts.universities !== academics.universities.length || academicCounts.programs !== academics.programs.length) {
  throw new Error("Unexpected academic import counts.");
}
console.log(`Published ${academicCounts.universities} universities and ${academicCounts.programs} programmes.`);
