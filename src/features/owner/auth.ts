import { z } from "zod";
import { supabaseEndpoint } from "../../lib/supabase";

export const accessCookie = "gm-owner-access";
export const refreshCookie = "gm-owner-refresh";

const sessionSchema = z.object({
  access_token: z.string().min(1), refresh_token: z.string().min(1), expires_in: z.number().positive(),
});
export type Session = z.infer<typeof sessionSchema>;

/** One uncached request to Supabase with the publishable key and, when given, the user's own token. */
export async function supabaseFetch(path: string, { token, headers, body, ...init }:
  Omit<RequestInit, "body" | "headers"> & { token?: string; headers?: Record<string, string>; body?: unknown } = {}) {
  const endpoint = supabaseEndpoint(path);
  if (!endpoint) throw new Error("No database configured.");
  return fetch(endpoint.url, {
    ...init,
    headers: {
      ...endpoint.headers, ...headers,
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body !== undefined && { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000),
  });
}

export function requestSession(grant: "password" | "refresh_token", body: Record<string, string>) {
  return supabaseFetch(`/auth/v1/token?grant_type=${grant}`, { method: "POST", body });
}

export const parseSession = async (response: Response) => sessionSchema.parse(await response.json());

/** A new session, null when the refresh token is refused, undefined when the service cannot be reached. */
export async function refreshSession(token: string) {
  try {
    const response = await requestSession("refresh_token", { refresh_token: token });
    if (response.ok) return await parseSession(response);
    return response.status === 400 || response.status === 401 ? null : undefined;
  } catch {
    return undefined;
  }
}

export function sessionCookies(session: Session) {
  const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };
  return [
    { name: accessCookie, value: session.access_token, ...options, maxAge: Math.max(1, session.expires_in - 60) },
    { name: refreshCookie, value: session.refresh_token, ...options, maxAge: 7 * 24 * 60 * 60 },
  ];
}
