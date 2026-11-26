"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { accessCookie, refreshCookie, supabaseFetch } from "@/features/owner/auth";
import { isOwner } from "@/features/owner/session";
import { recordNames, recordSchemas, type RecordName, type Stored } from "./records";

// Server Functions are public endpoints: each validates its input and acts only with the caller's own token.
// Row level security refuses every account but the owner. Nothing here is logged.

type Refused = { state: "signed-out" } | { state: "unavailable" } | { state: "error" };
export type Loaded = Refused | { state: "account"; plannerAvailable: boolean; records: Partial<Record<RecordName, Stored>> };
export type Saved = Refused | { state: "saved"; revision: number } | { state: "conflict"; stored: Stored | null };

const name = z.enum(recordNames as [RecordName, ...RecordName[]]);
const rows = z.array(z.object({ key: name, record: z.unknown(), revision: z.number().int() }));

async function ownerToken(): Promise<string | Refused> {
  const jar = await cookies();
  const token = jar.get(accessCookie)?.value;
  // A refresh cookie alone means renewal could not reach the service.
  if (!token) return { state: jar.has(refreshCookie) ? "error" : "signed-out" };
  return await isOwner(token) ? token : { state: "signed-out" };
}

async function read(token: string, only?: RecordName) {
  const response = await supabaseFetch(`/rest/v1/owner_record?select=key,record,revision${only ? `&key=eq.${only}` : "&key=neq.device-key"}`, { token });
  // The table does not exist yet: the code was deployed before its migration.
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Read failed.");
  return rows.parse(await response.json());
}

export async function loadRecords(): Promise<Loaded> {
  try {
    const token = await ownerToken();
    if (typeof token !== "string") return token;
    const [found, plannerAvailable] = await Promise.all([
      read(token),
      supabaseFetch("/rest/v1/rpc/owner_planner_available", { token })
        .then(async (response) => response.ok && await response.json() === true)
        .catch(() => false),
    ]);
    if (!found) return { state: "unavailable" };
    return { state: "account", plannerAvailable, records: Object.fromEntries(found.map(({ key, record, revision }) => [key, { record, revision }])) };
  } catch {
    return { state: "error" };
  }
}

/** The key that encrypts unsent changes on this owner's devices. Made once and kept under row level security. */
export async function deviceKey(): Promise<string | null> {
  try {
    const token = await ownerToken();
    if (typeof token !== "string") return null;
    const stored = async () => {
      const response = await supabaseFetch("/rest/v1/owner_record?select=record&key=eq.device-key", { token });
      if (!response.ok) return null;
      return z.array(z.object({ record: z.object({ key: z.string() }) })).parse(await response.json())[0]?.record.key ?? null;
    };
    const existing = await stored();
    if (existing) return existing;
    const secret = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64");
    // A second device may make it first; whichever was stored is the one used.
    await supabaseFetch("/rest/v1/owner_record", { token, method: "POST", body: { key: "device-key", record: { key: secret } } });
    return await stored();
  } catch {
    return null;
  }
}

/** Saves only when the stored revision is still the one the caller started from. */
export async function saveRecord(key: RecordName, record: unknown, revision: number): Promise<Saved> {
  const input = z.object({ key: name, revision: z.number().int().min(0).max(2_000_000_000) }).safeParse({ key, revision });
  if (!input.success) return { state: "error" };
  const value = recordSchemas[input.data.key].safeParse(record);
  if (!value.success) return { state: "error" };
  try {
    const token = await ownerToken();
    if (typeof token !== "string") return token;
    const next = input.data.revision + 1;
    const response = await supabaseFetch(input.data.revision
      ? `/rest/v1/owner_record?key=eq.${input.data.key}&revision=eq.${input.data.revision}`
      : "/rest/v1/owner_record", {
      token, method: input.data.revision ? "PATCH" : "POST", headers: { Prefer: "return=representation" },
      body: { key: input.data.key, record: value.data, revision: next },
    });
    if (response.status === 404) return { state: "unavailable" };
    if (response.ok && (await response.json() as unknown[]).length) return { state: "saved", revision: next };
    if (!response.ok && response.status !== 409) return { state: "error" };
    const current = (await read(token, input.data.key))?.[0];
    return { state: "conflict", stored: current ? { record: current.record, revision: current.revision } : null };
  } catch {
    return { state: "error" };
  }
}
