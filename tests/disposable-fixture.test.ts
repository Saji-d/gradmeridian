import { expect, test } from "vitest";
import { fixturePort } from "./disposable-fixture";

test("requires explicit opt-in on a dedicated local API port", () => {
  expect(fixturePort("http://127.0.0.1:55321", "1")).toBe("55321");
  expect(() => fixturePort("http://127.0.0.1:55321", undefined)).toThrow();
  for (const api of ["http://127.0.0.1:54321", "https://fixture.supabase.co",
    "http://127.0.0.1.example.com:55321", "http://127.0.0.1:55321/auth", "http://127.0.0.1:65536"]) {
    expect(() => fixturePort(api, "1")).toThrow();
  }
});
