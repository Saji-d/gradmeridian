import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export const fixtureProject = "gradmeridian-fixture";
const database = `supabase_db_${fixtureProject}`;
const gateway = `supabase_kong_${fixtureProject}`;
const guard = readFileSync("supabase/tests/require-disposable.sql", "utf8");

export function fixturePort(api: string, optIn: string | undefined) {
  const port = /^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})$/.exec(api)?.[1];
  if (optIn !== "1" || !port || Number(port) > 65535 || port === "54321") {
    throw new Error("Owner fixtures require OWNER_TEST_DISPOSABLE=1 and a dedicated 127.0.0.1 API port.");
  }
  return port;
}

function docker(args: string[], input?: string) {
  return execFileSync("docker", ["--host", "unix:///var/run/docker.sock", ...args], { input }).toString().trim();
}

export function fixtureSql(api: string, statement: string) {
  const optIn = process.env.OWNER_TEST_DISPOSABLE;
  const port = fixturePort(api, optIn);
  const bindings = docker(["port", gateway, "8000/tcp"]).split("\n");
  const volume = docker(["inspect", "--format",
    '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}', database]);
  if (!bindings.some((binding) => binding === `127.0.0.1:${port}` || binding === `0.0.0.0:${port}`)
    || volume !== database) {
    throw new Error("Owner fixtures require the dedicated disposable gateway and database volume.");
  }
  return docker(["exec", "-i", database, "psql", "-X", "-qtA", "-h", "/var/run/postgresql", "-U", "postgres",
    "-v", `disposable_fixture=${optIn}`], `${guard}\n${statement}`);
}
