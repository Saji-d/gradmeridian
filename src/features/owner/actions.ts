"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { profileImportSchema } from "@/features/profile/profile";
import { accessCookie, parseSession, refreshCookie, requestSession, sessionCookies, supabaseFetch, type Session } from "./auth";
import { isOwner } from "./session";

// Server Functions are public endpoints: each one validates its input and acts only with the caller's own token.
// Nothing here is logged, and errors returned to the browser carry no service detail.
const unavailable = "Owner sign-in is unavailable.";
const credentials = z.object({ email: z.email().max(320), password: z.string().min(1).max(72) });
const passwords = z.object({ current: z.string().min(1).max(72), next: z.string().min(12).max(72) });

const token = async () => (await cookies()).get(accessCookie)?.value;

async function store(session: Session) {
  const jar = await cookies();
  for (const cookie of sessionCookies(session)) jar.set(cookie);
}

const revoke = (access: string, scope: "local" | "others") =>
  supabaseFetch(`/auth/v1/logout?scope=${scope}`, { method: "POST", token: access });

/** Returns an error message, or an empty string on success. */
export async function signIn(email: string, password: string): Promise<string> {
  const input = credentials.safeParse({ email, password });
  if (!input.success) return "Email or password is incorrect.";
  try {
    const response = await requestSession("password", input.data);
    if (response.status === 429) return "Too many attempts. Try again later.";
    if (response.status === 400 || response.status === 401) return "Email or password is incorrect.";
    if (!response.ok) return unavailable;
    const session = await parseSession(response);
    // Any account other than the designated owner is signed straight out again.
    if (!await isOwner(session.access_token).catch(() => false)) {
      await revoke(session.access_token, "local");
      return unavailable;
    }
    await store(session);
    return "";
  } catch {
    return unavailable;
  }
}

export async function signOut(): Promise<void> {
  const access = await token();
  const jar = await cookies();
  jar.delete(accessCookie);
  jar.delete(refreshCookie);
  if (access) await revoke(access, "local").catch(() => {});
}

export async function changePassword(current: string, next: string): Promise<string> {
  const input = passwords.safeParse({ current, next });
  if (!input.success) return "Use a new password of 12 to 72 characters.";
  const failed = "Could not change the password. Try again later.";
  try {
    const access = await token();
    if (!access || !await isOwner(access)) return "Sign in again to change the password.";
    const user = await supabaseFetch("/auth/v1/user", { token: access });
    if (!user.ok) return failed;
    const { email } = z.object({ email: z.string() }).parse(await user.json());
    const response = await requestSession("password", { email, password: input.data.current });
    if (!response.ok) return "Current password is incorrect.";
    const session = await parseSession(response);
    const update = await supabaseFetch("/auth/v1/user", {
      method: "PUT", token: session.access_token, body: { password: input.data.next },
    });
    await store(session);
    if (!update.ok) return "The new password was refused. Choose a longer, different one.";
    await revoke(session.access_token, "others");
    return "";
  } catch {
    return failed;
  }
}

// Row level security refuses these writes for every account but the owner.
async function write(path: string, init: Parameters<typeof supabaseFetch>[1]) {
  try {
    const access = await token();
    if (!access || !await isOwner(access)) return false;
    return (await supabaseFetch(path, { ...init, token: access })).ok;
  } catch {
    return false;
  }
}

export async function saveOwnerProfile(value: unknown): Promise<boolean> {
  const record = profileImportSchema.safeParse(value);
  if (!record.success) return false;
  return write("/rest/v1/owner_profile?on_conflict=user_id", {
    method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: { record: record.data },
  });
}

export async function deleteOwnerProfile(): Promise<boolean> {
  return write("/rest/v1/owner_profile?user_id=not.is.null", { method: "DELETE" });
}
