import assert from "node:assert/strict";

const base = new URL(process.argv[2] ?? "https://gradmeridian.vercel.app");
const loopback = base.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
assert(base.protocol === "https:" || loopback, "Use an HTTPS origin or a local HTTP origin.");
assert(!base.username && !base.password && base.pathname === "/" && !base.search && !base.hash, "Supply a bare origin.");

const pages = [
  ["/", "Study Abroad workspace"],
  ["/scholarships?q=daad", "Development-Related Postgraduate Courses"],
  ["/scholarships/family-shortlist", "Spouse-friendly and fully funded shortlist"],
  ["/family/preparation", "Country preparation guides"],
  ["/universities", "Universities"],
  ["/programs", "Programs"],
  ["/ielts", "IELTS Academy"],
  ["/ielts/study-plan", "Study plan"],
  ["/ielts/progress", "IELTS progress"],
  ["/applications", "Applications", true],
  ["/documents", "Documents", true],
  ["/calendar", "Calendar", true],
  ["/notifications", "Reminders", true],
  ["/bookmarks", "Bookmarks", true],
  ["/profile", "Profile", true],
  ["/settings", "Settings", true],
  ["/owner", "Owner sign-in", true],
  ["/admin", "Administration is unavailable in this release.", true],
];

function fetchPage(path) {
  return fetch(new URL(path, base), { redirect: "error", signal: AbortSignal.timeout(12_000) });
}

const nonces = new Set();
for (const [path, marker, privatePage] of pages) {
  const response = await fetchPage(path);
  const body = await response.text();
  assert.equal(response.status, 200, path);
  assert(body.includes(marker), `${path} missing expected content`);
  const policy = response.headers.get("content-security-policy") ?? "";
  const nonce = policy.match(/'nonce-([^']+)'/)?.[1];
  assert(nonce && !nonces.has(nonce), `${path} missing a fresh script nonce`);
  assert(policy.includes("frame-ancestors 'none'") && policy.includes("form-action 'self'")
    && !/unsafe-(inline|eval)/.test(policy), `${path} unexpected security policy`);
  nonces.add(nonce);
  assert.equal(response.headers.get("referrer-policy"), "no-referrer", path);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff", path);
  if (base.protocol === "https:") assert.match(response.headers.get("strict-transport-security") ?? "", /max-age=[1-9]\d*/, path);
  if (privatePage) {
    assert.match(response.headers.get("cache-control") ?? "", /\bno-store\b/, path);
    assert.match(response.headers.get("x-robots-tag") ?? "", /\bnoindex\b/, path);
  }
  console.log(`200 ${path}`);
}

for (const path of ["/sign-in", "/settings/export", "/scholarships/does-not-exist"]) {
  const response = await fetchPage(path);
  assert.equal(response.status, 404, path);
  await response.body?.cancel();
  console.log(`404 ${path}`);
}
