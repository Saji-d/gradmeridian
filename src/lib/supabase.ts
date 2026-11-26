function isPublishableKey(key: string) {
  if (key.startsWith("sb_publishable_")) return true;
  try {
    const parts = key.split(".");
    return parts.length === 3 && JSON.parse(Buffer.from(parts[1], "base64url").toString()).role === "anon";
  } catch {
    return false;
  }
}

/** The configured API address and publishable key, or null when no database is configured. */
export function supabaseEndpoint(path: string) {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
  if (!SUPABASE_URL && !SUPABASE_PUBLISHABLE_KEY) return null;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) throw new Error("Incomplete catalogue database configuration.");

  if (!isPublishableKey(SUPABASE_PUBLISHABLE_KEY)) throw new Error("Use a Supabase publishable key or legacy anon key.");

  const url = new URL(path, SUPABASE_URL);
  if (url.protocol !== "https:" && !(url.protocol === "http:" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) {
    throw new Error("Use HTTPS or a loopback Supabase instance.");
  }
  return { url, headers: { apikey: SUPABASE_PUBLISHABLE_KEY } };
}
