import { cookies } from "next/headers";
import { profileImportSchema } from "@/features/profile/profile";
import { supabaseFetch, accessCookie, refreshCookie } from "./auth";

export type Owner = { state: "guest" } | { state: "error" } | { state: "owner"; record: unknown };

/** The database decides who the owner is. The token is verified there on every call. */
export async function isOwner(token: string) {
  const response = await supabaseFetch("/rest/v1/rpc/is_owner", { method: "POST", token, body: {} });
  if (response.status === 401) return false;
  if (!response.ok) throw new Error("Owner check failed.");
  return await response.json() === true;
}

export async function loadOwner(): Promise<Owner> {
  const jar = await cookies();
  const token = jar.get(accessCookie)?.value;
  // A refresh token without an access token means renewal could not reach the service.
  if (!token) return { state: jar.has(refreshCookie) ? "error" : "guest" };
  try {
    if (!await isOwner(token)) return { state: "guest" };
    const response = await supabaseFetch("/rest/v1/owner_profile?select=record", { token });
    if (!response.ok) return { state: "error" };
    const rows = await response.json() as { record: unknown }[];
    const record = rows[0]?.record ?? null;
    // An unreadable record is reported rather than replaced.
    if (record !== null && !profileImportSchema.safeParse(record).success) return { state: "error" };
    return { state: "owner", record };
  } catch {
    return { state: "error" };
  }
}
