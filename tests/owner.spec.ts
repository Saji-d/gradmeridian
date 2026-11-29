import { devices, expect, test, type APIRequestContext, type Download, type Page } from "@playwright/test";
import { fixtureSql } from "./disposable-fixture";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Needs the local stack and fictional users. See docs/TESTING.md. Never point this at a hosted project.
const api = process.env.SUPABASE_URL ?? "";
const key = process.env.SUPABASE_PUBLISHABLE_KEY ?? "";
const serviceKey = process.env.OWNER_TEST_SERVICE_KEY ?? "";
const configured = Boolean(api || key || serviceKey || process.env.OWNER_TEST_DISPOSABLE);
const privatePaths = ["/profile", "/settings", "/my-matches", "/owner"];

test("shows a plain unavailable state without a database", async ({ page }) => {
  test.skip(Boolean(api || key), "A database is configured.");
  await page.goto("/owner");
  await expect(page.getByText("Owner sign-in is unavailable.")).toBeVisible();
  await expect(page.locator("input[type=password]")).toHaveCount(0);
});

test("keeps the sign-in page private and without sign-up", async ({ page }) => {
  const response = await page.goto("/owner");
  const headers = await response!.allHeaders();
  expect(headers["cache-control"]).toContain("no-store");
  expect(headers["x-robots-tag"]).toBe("noindex");
  await expect(page.getByText(/sign up|create account|forgot|reset password/i)).toHaveCount(0);
});

const suffix = Date.now().toString(36);
const password = `Fictional-${suffix}-passphrase`;
const owner = { email: `owner-${suffix}@example.test`, id: "" };
const other = { email: `other-${suffix}@example.test`, id: "" };
const secret = `FictionalOwnerSentinel${suffix}`;
const guest = "FictionalGuestSentinel";

function sql(statement: string) {
  return fixtureSql(api, statement);
}

async function tokenFor(request: APIRequestContext, email: string) {
  const response = await request.post(`${api}/auth/v1/token?grant_type=password`, { headers: { apikey: key }, data: { email, password } });
  expect(response.status()).toBe(200);
  return (await response.json()).access_token as string;
}

async function signIn(page: Page, email: string, secretWord = password) {
  await page.goto("/owner");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(secretWord);
  await page.getByRole("button", { name: "Sign in" }).click();
}

function files(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(directory, entry.name)) : [join(directory, entry.name)]);
}

test.describe("with the local stack", () => {
  test.skip(!configured, "Set the disposable fixture variables to run owner sign-in tests.");
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async ({ playwright }) => {
    if (!key || !serviceKey) throw new Error("Owner fixtures need the disposable stack keys.");
    sql("select 1;");
    const request = await playwright.request.newContext({ maxRedirects: 0 });
    for (const user of [owner, other]) {
      const response = await request.post(`${api}/auth/v1/admin/users`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        data: { email: user.email, password, email_confirm: true },
      });
      expect(response.status()).toBe(200);
      const { id } = await response.json();
      expect(id).toMatch(/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i);
      user.id = id;
    }
    await request.dispose();
    sql("delete from owner_private.owner; delete from public.owner_profile; delete from public.owner_record;");
  });

  test.afterAll(() => {
    if (owner.id) sql(`delete from auth.users where id::text in ('${owner.id}', '${other.id}');`);
  });

  test("is unavailable before an owner is designated", async ({ page, context }) => {
    await signIn(page, owner.email);
    await expect(page.getByText("Owner sign-in is unavailable.")).toBeVisible();
    expect(await context.cookies()).toEqual([]);
    sql(`insert into owner_private.owner (user_id) values ('${owner.id}');`);
  });

  test("syncs private supervisor outreach and follow-ups", async ({ page, browser, baseURL, request }) => {
    await signIn(page, owner.email);
    await expect(page).toHaveURL(/\/profile$/);
    await page.goto("/applications");
    const form = page.getByRole("form", { name: "Add supervisor" });
    const name = `Supervisor-${secret}`;
    await form.getByLabel("Supervisor name").fill(name);
    await form.getByLabel("Institution").fill("Fictional University");
    await form.getByLabel("Outreach status").selectOption("Contacted");
    await form.getByLabel("Follow-up date").fill("2025-01-01");
    await form.getByRole("button", { name: "Add supervisor" }).click();
    await expect.poll(() => sql("select record from public.owner_record where key = 'applications'")).toContain(name);
    expect(await page.evaluate(() => localStorage.getItem("gradmeridian-applications-v1"))).toBeNull();
    const second = await browser.newContext({ baseURL });
    try {
      const otherDevice = await second.newPage();
      await otherDevice.goto("/notifications");
      await expect(otherDevice.getByRole("heading", { name: "Supervisor follow-ups" })).toHaveCount(0);
      for (const path of ["/applications", "/notifications"]) {
        for (const headers of [undefined, { RSC: "1" }]) {
          const response = await request.get(path, { headers });
          expect(response.ok()).toBe(true);
          expect(await response.text()).not.toContain(name);
        }
      }
      await signIn(otherDevice, owner.email);
      await expect(otherDevice).toHaveURL(/\/profile$/);
      await otherDevice.goto("/notifications");
      await otherDevice.getByRole("link", { name, exact: true }).click();
      await otherDevice.getByRole("button", { name: new RegExp(name) }).click();
      const editor = otherDevice.getByRole("form", { name: "Edit supervisor" });
      await editor.getByLabel("Outreach status").selectOption("Replied");
      await editor.getByRole("button", { name: "Save supervisor" }).click();
      await expect.poll(() => sql("select record from public.owner_record where key = 'applications'")).toContain("Replied");
      await otherDevice.goto("/notifications");
      await expect(otherDevice.getByRole("heading", { name: "Supervisor follow-ups" })).toBeVisible();
      await expect(otherDevice.getByRole("link", { name, exact: true })).toHaveCount(0);
    } finally {
      await second.close();
      sql("delete from public.owner_record where key = 'applications';");
    }
  });

  test("syncs a reviewed notification without exposing the read state to guests", async ({ page, browser, baseURL, request }) => {
    test.skip(process.env.OWNER_TEST_INTAKE !== "1", "Requires the disposable intake announcement fixture.");
    const slug = "chevening-bangladesh";
    const cycleId = `${slug}:synthetic-owner-cycle`;
    const records = () => sql("select record from public.owner_record where key = 'bookmarks'");
    await signIn(page, owner.email);
    await expect(page).toHaveURL(/\/profile$/);
    await page.goto(`/scholarships/${slug}`);
    const bookmark = page.getByRole("button", { name: /Bookmark Chevening/ });
    await expect(bookmark).toBeVisible();
    await expect(async () => {
      if (await bookmark.getAttribute("aria-pressed") === "false") await bookmark.click();
      await expect(bookmark).toHaveAttribute("aria-pressed", "true", { timeout: 750 });
    }).toPass();
    await expect.poll(records).toContain(slug);
    await page.goto("/bookmarks");
    const update = page.getByRole("button", { name: /mark .* synthetic intake update as read/i });
    await expect(update).toBeVisible();
    await update.click();
    await expect.poll(records).toContain(cycleId);
    await expect(update).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem("gradmeridian-bookmarks-v1"))).toBeNull();

    const second = await browser.newContext({ baseURL });
    try {
      const otherDevice = await second.newPage();
      await otherDevice.goto("/bookmarks");
      await expect(otherDevice.getByRole("link", { name: /Chevening Scholarships/ })).toHaveCount(0);
      expect(await (await request.get("/bookmarks")).text()).not.toContain('"readIntakes"');
      await signIn(otherDevice, owner.email);
      await expect(otherDevice).toHaveURL(/\/profile$/);
      await otherDevice.goto("/bookmarks");
      await expect(otherDevice.getByRole("link", { name: /Chevening Scholarships/ })).toBeVisible();
      await expect(otherDevice.getByText("No unread updates for your bookmarks.")).toBeVisible();
    } finally {
      await second.close();
      sql("delete from public.owner_record where key = 'bookmarks';");
    }
  });

  for (const device of ["Desktop Chrome", "Pixel 7"] as const) {
    test(`${device}: signs in, imports, saves and signs out without leaving private data`, async ({ browser, baseURL }) => {
      sql("delete from public.owner_profile;");
      const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices[device];
      const context = await browser.newContext({ baseURL, viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });
      const page = await context.newPage();
      const logs: string[] = [];
      const urls: string[] = [];
      page.on("console", (message) => logs.push(message.text()));
      context.on("request", (request) => urls.push(request.url()));

      // A guest profile already in this browser stays separate until the owner approves an import.
      await page.goto("/profile");
      await page.getByLabel("University", { exact: true }).fill(guest);
      await page.getByRole("button", { name: "Save profile" }).click();
      await expect(page.getByText("Profile saved.")).toBeVisible();

      await signIn(page, owner.email, "Wrong-fictional-passphrase");
      await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
      await signIn(page, owner.email);
      await expect(page).toHaveURL(/\/profile$/);
      await expect(page.getByText(/saved privately\s+to your account/)).toBeVisible();
      for (const cookie of await context.cookies()) expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" });
      await expect(page.getByLabel("University", { exact: true })).toHaveValue("");
      await expect(page.getByLabel("Nationality")).toHaveValue("BD");
      await expect(page.getByLabel("Time zone")).toHaveValue("Asia/Dhaka");
      await expect(page.getByLabel("Comparison currency")).toHaveValue("BDT");
      for (const unknown of ["IELTS overall band", "Tuition budget amount", "Target intake", "Preferred specialisation"]) {
        await expect(page.getByLabel(unknown)).toHaveValue("");
      }

      page.once("dialog", (dialog) => dialog.dismiss());
      await page.getByRole("button", { name: "Import this browser’s profile" }).click();
      await expect(page.getByLabel("University", { exact: true })).toHaveValue("");
      expect(sql("select count(*) from public.owner_profile")).toBe("0");
      page.once("dialog", (dialog) => dialog.accept());
      await page.getByRole("button", { name: "Import this browser’s profile" }).click();
      await expect(page.getByText(/Browser profile imported/)).toBeVisible();
      await expect(page.getByLabel("University", { exact: true })).toHaveValue(guest);
      expect(await page.evaluate(() => localStorage.getItem("gradmeridian-profile"))).toBeNull();

      await page.getByText("Import profile JSON", { exact: true }).click();
      await page.getByLabel("Profile JSON file").setInputFiles({
        name: "fictional.json", mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify({ version: 1, profile: { university: secret, nationality: "BD" } })),
      });
      await expect(page.getByText("Profile imported.")).toBeVisible();
      await page.getByRole("heading", { name: "Study goals" }).click();
      await page.getByLabel("Preferred specialisation").fill("Fictional specialisation");
      await page.getByRole("button", { name: "Save profile" }).click();
      await expect(page.getByText("Profile saved.")).toBeVisible();
      await page.reload();
      await expect(page.getByLabel("University", { exact: true })).toHaveValue(secret);
      await page.goto("/my-matches");
      await expect(page.getByRole("heading", { name: "2028 programme shortlist" })).toBeVisible();
      const topProgramme = page.locator('section[aria-labelledby="programme-matches"] article').first();
      await expect(topProgramme).toContainText("· Canada");
      await topProgramme.getByText(/Eligibility and preparation/).click();
      await expect(topProgramme.getByText("Canada master’s duration · satisfied for reference")).toBeVisible();
      await expect(topProgramme.getByText("Separate proof of funds for two.")).toBeVisible();
      await expect(page.getByText("2028 admissions · unknown").first()).toBeVisible();
      await expect(page.getByRole("article").first()).toBeVisible();
      await page.goto("/settings");
      await page.getByLabel("Prioritize these countries").fill("FI");
      await page.getByRole("button", { name: "Save destinations" }).click();
      await expect(page.getByText("Destination preferences saved.")).toBeVisible();
      const download = page.waitForEvent("download");
      await page.getByRole("button", { name: "Download JSON" }).click();
      expect(readFileSync(await (await download).path(), "utf8")).toContain(secret);
      expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie])))
        .not.toContain(secret);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);

      // Signed out visitors, other accounts and anonymous API calls get nothing.
      const stranger = await browser.newContext({ baseURL });
      for (const path of [...privatePaths, "/", "/scholarships", "/search-index"]) {
        for (const headers of [{}, { RSC: "1" }] as Record<string, string>[]) {
          const body = await (await stranger.request.get(path, { headers })).text();
          for (const value of [secret, owner.email, owner.id]) expect(body, path).not.toContain(value);
        }
      }
      const anonymous = await stranger.request.get(`${api}/rest/v1/owner_profile`, { headers: { apikey: key } });
      expect(anonymous.status()).toBe(401);
      const headers = { apikey: key, Authorization: `Bearer ${await tokenFor(stranger.request, other.email)}` };
      const rows = `${api}/rest/v1/owner_profile?select=*`;
      expect(await (await stranger.request.get(rows, { headers })).json()).toEqual([]);
      for (const user_id of [owner.id, other.id]) {
        const forged = await stranger.request.post(rows, {
          headers: { ...headers, Prefer: "resolution=merge-duplicates" }, data: { user_id, record: {} },
        });
        expect(forged.status()).toBe(403);
      }
      const changes = { headers: { ...headers, Prefer: "return=representation" } };
      const target = `${api}/rest/v1/owner_profile?user_id=eq.${owner.id}`;
      expect(await (await stranger.request.patch(target, { ...changes, data: { record: {} } })).json()).toEqual([]);
      expect(await (await stranger.request.delete(target, changes)).json()).toEqual([]);
      expect(sql("select count(*) from public.owner_profile")).toBe("1");
      const visitor = await stranger.newPage();
      await signIn(visitor, other.email);
      await expect(visitor.getByText("Owner sign-in is unavailable.")).toBeVisible();
      expect(await stranger.cookies()).toEqual([]);
      await stranger.close();

      // An expired access cookie is renewed from the refresh cookie.
      await context.clearCookies({ name: "gm-owner-access" });
      await page.goto("/profile");
      await expect(page.getByLabel("University", { exact: true })).toHaveValue(secret);

      const second = await context.newPage();
      await second.goto("/profile");
      await expect(second.getByLabel("University", { exact: true })).toHaveValue(secret);
      await second.getByLabel("University", { exact: true }).fill(`${secret}-unsaved`);
      await page.goto("/owner");
      // Patched after navigation: a new document would discard it.
      await page.evaluate(() => {
        const setItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (key === "gradmeridian-signed-out") throw new DOMException("Storage blocked", "SecurityError");
          return setItem.call(this, key, value);
        };
      });
      await page.getByRole("button", { name: "Sign out" }).click();
      await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
      expect(await context.cookies()).toEqual([]);
      await expect(second.getByLabel("University", { exact: true })).toHaveValue("");
      expect(await page.evaluate(() => localStorage.getItem("gradmeridian-signed-out"))).toBeNull();
      await page.goBack();
      await page.goto("/profile");
      await expect(page.getByLabel("University", { exact: true })).toHaveValue("");
      expect(await page.content()).not.toContain(secret);
      expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toContain(secret);
      expect([...logs, ...urls].join("\n")).not.toMatch(new RegExp(`${secret}|${password}|${suffix}%40|${suffix}@`));
      await context.close();
    });
  }

  test("keeps saved work in the account across devices and hides it at sign-out", async ({ browser, baseURL, request }) => {
    sql("delete from public.owner_record;");
    const note = `FictionalApplication${suffix}`;
    const first = await browser.newContext({ baseURL });
    const page = await first.newPage();
    const bookmark = (target: Page) => target.getByRole("button", { name: /Bookmark Development-Related/ });
    const search = "/scholarships?q=development+related";

    // Saved before signing in, as a visitor.
    await page.goto(search);
    await bookmark(page).click();
    await expect(bookmark(page)).toHaveAttribute("aria-pressed", "true");

    await signIn(page, owner.email);
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText(/still holds bookmarks/)).toBeVisible();
    page.once("dialog", (dialog) => dialog.accept());
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Add to my account" }).click();
    await download;
    await expect(page.getByText("Added to your account and removed from this browser.")).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("gradmeridian-bookmarks-v1"))).toBeNull();
    expect(sql("select record->>'scholarships' from public.owner_record where key = 'bookmarks'")).toContain("daad");

    await page.goto("/applications");
    const name = page.getByRole("textbox", { name: "Application name" });
    await name.fill(note);
    await name.press("Enter");
    await expect.poll(() => sql("select count(*) from public.owner_record where key = 'applications'")).toBe("1");

    await page.goto("/ielts/pathway");
    await page.getByRole("checkbox", { name: "Mark listening course complete" }).check();
    await expect.poll(() => sql("select record->'pathway'->>'listening' from public.owner_record where key = 'ielts'")).toBe("true");
    const draft = `FictionalWritingDraft${suffix}`;
    await page.goto("/ielts/writing");
    await page.getByLabel("Practice task").selectOption("task1-energy");
    await page.getByLabel("Your draft").fill(draft);
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect.poll(() => sql("select record->'drafts'->>'task1-energy' from public.owner_record where key = 'ielts'")).toBe(draft);

    // A second device loads everything on sign-in and writes nothing to browser storage.
    const { viewport, userAgent, isMobile, hasTouch } = devices["Pixel 7"];
    const second = await browser.newContext({ baseURL, viewport, userAgent, isMobile, hasTouch });
    const phone = await second.newPage();
    await signIn(phone, owner.email);
    await expect(phone).toHaveURL(/\/profile$/);
    await phone.goto("/applications");
    await expect(phone.getByText(note).first()).toBeVisible();
    await phone.goto("/ielts/pathway");
    await expect(phone.getByRole("checkbox", { name: "Mark listening course complete" })).toBeChecked();
    await phone.goto("/ielts/writing");
    await phone.getByLabel("Practice task").selectOption("task1-energy");
    await expect(phone.getByLabel("Your draft")).toHaveValue(draft);
    expect(await phone.evaluate(() => localStorage.getItem("gradmeridian-ielts-v1"))).toBeNull();
    for (const headers of [{}, { RSC: "1" }] as Record<string, string>[]) {
      expect(await (await request.get("/ielts/writing", { headers })).text()).not.toContain(draft);
    }
    await phone.goto(search);
    await expect(bookmark(phone)).toHaveAttribute("aria-pressed", "true");
    expect(await phone.evaluate(() => JSON.stringify({ ...localStorage }))).not.toMatch(/FictionalApplication|daad/);

    // A device with a stale copy adds to the newer one instead of replacing it.
    await page.goto("/universities");
    await expect(page.getByRole("button", { name: /^Bookmark / }).first()).toBeEnabled();
    await bookmark(phone).click();
    await expect.poll(() => sql("select record->>'scholarships' from public.owner_record where key = 'bookmarks'")).toBe("[]");
    await page.getByRole("button", { name: /^Bookmark / }).first().click();
    await expect.poll(() => sql("select jsonb_array_length(record->'universities') from public.owner_record where key = 'bookmarks'")).toBe("1");
    expect(sql("select record->>'scholarships' from public.owner_record where key = 'bookmarks'")).toBe("[]");

    // Both devices bookmark the same unsaved item from stale copies: it stays bookmarked.
    await phone.goto("/programs");
    await page.goto("/programs");
    const programme = (target: Page) => target.getByRole("button", { name: /^Bookmark / }).first();
    await expect(programme(page)).toBeVisible();
    await expect(programme(phone)).toBeVisible();
    const programmes = () => sql("select jsonb_array_length(record->'programs') from public.owner_record where key = 'bookmarks'");
    await programme(phone).click();
    await expect.poll(programmes).toBe("1");
    await programme(page).click();
    await expect(programme(page)).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await expect(programme(page)).toHaveAttribute("aria-pressed", "true");
    expect(programmes()).toBe("1");

    // Visitors and other accounts get nothing.
    const rows = `${api}/rest/v1/owner_record?select=*`;
    expect(sql("select count(*) from public.owner_record where key = 'device-key'")).toBe("1");
    expect((await request.get(rows, { headers: { apikey: key } })).status()).toBe(401);
    const headers = { apikey: key, Authorization: `Bearer ${await tokenFor(request, other.email)}` };
    expect(await (await request.get(rows, { headers })).json()).toEqual([]);
    for (const path of ["/", "/applications", "/bookmarks", "/documents"]) {
      expect(await (await request.get(path)).text()).not.toContain(note);
    }

    // Signing out hides the data and keeps it saved.
    await phone.goto("/owner");
    await phone.getByRole("button", { name: "Sign out" }).click();
    await expect(phone.getByRole("button", { name: "Sign in" })).toBeVisible();
    await phone.goto("/applications");
    await expect(phone.getByRole("textbox", { name: "Application name" })).toBeVisible();
    await expect(phone.getByText(note)).toHaveCount(0);
    expect(sql("select count(*) from public.owner_record where key <> 'device-key'")).toBe("3");
    await first.close();
    await second.close();
  });

  const applications = (path: string) => sql(`select jsonb_path_query_first(record, '${path}') #>> '{}' from public.owner_record where key = 'applications'`);
  // Every account read and write is a Server Function call; failing them is the same as losing the connection.
  const cut = (target: Page) => target.route("**/*", (route) =>
    route.request().headers()["next-action"] ? route.abort() : route.continue());

  test("does not revert another device's fields and recovers changes from a closed page", async ({ browser, baseURL }) => {
    sql("delete from public.owner_record where key <> 'device-key';");
    const name = `FictionalOffline${suffix}`;
    const first = await browser.newContext({ baseURL });
    const second = await browser.newContext({ baseURL });
    const laptop = await first.newPage();
    const phone = await second.newPage();
    for (const page of [laptop, phone]) {
      await signIn(page, owner.email);
      await expect(page).toHaveURL(/\/profile$/);
    }
    await laptop.goto("/applications");
    const field = laptop.getByRole("textbox", { name: "Application name" });
    await field.fill(name);
    await field.press("Enter");
    await expect.poll(() => applications("$.applications[0].name")).toBe(name);
    const url = laptop.url();
    await phone.goto(url);
    await expect(phone.getByRole("heading", { name })).toBeVisible();

    // The phone changes the status; the laptop, still showing the old one, edits only the notes.
    await phone.getByLabel("Status").selectOption("Submitted");
    await phone.getByRole("button", { name: "Save application" }).click();
    await expect.poll(() => applications("$.applications[0].status")).toBe("Submitted");
    await laptop.getByLabel("Notes", { exact: true }).fill("laptop note");
    await laptop.getByRole("button", { name: "Save application" }).click();
    await expect.poll(() => applications("$.applications[0].notes")).toBe("laptop note");
    expect(applications("$.applications[0].status")).toBe("Submitted");

    // Offline, then the page is closed before the change could be sent.
    await laptop.reload();
    await expect(laptop.getByRole("heading", { name })).toBeVisible();
    await cut(laptop);
    await laptop.getByLabel("Interview preparation").fill("written offline");
    await laptop.getByRole("button", { name: "Save application" }).click();
    await expect(laptop.getByText("Some changes are not saved to your account yet.", { exact: false })).toBeVisible();
    const onDevice = () => new Promise<string>((resolve) => {
      const open = indexedDB.open("gradmeridian-outbox");
      open.onsuccess = () => {
        const all = open.result.transaction("unsent").objectStore("unsent").getAll();
        all.onsuccess = () => resolve(JSON.stringify(all.result.map((row) => [row.name, new TextDecoder().decode(row.data)])));
      };
    });
    await expect.poll(() => laptop.evaluate(onDevice)).toContain("applications");
    const stored = await laptop.evaluate(onDevice) + await laptop.evaluate(() => JSON.stringify({ ...localStorage }));
    for (const value of ["written offline", name]) expect(stored).not.toContain(value);

    // Signing out elsewhere in this browser warns about the unsent change.
    const other = await first.newPage();
    await other.goto("/owner");
    other.once("dialog", (dialog) => dialog.dismiss());
    await other.getByRole("button", { name: "Sign out" }).click();
    await expect(other.getByText("You are still signed in.", { exact: false })).toBeVisible();
    await other.close();

    await laptop.close();
    expect(applications("$.applications[0].interviewNotes")).toBe("");
    const reopened = await first.newPage();
    await reopened.goto(url);
    await expect.poll(() => applications("$.applications[0].interviewNotes")).toBe("written offline");
    await expect(reopened.getByLabel("Interview preparation")).toHaveValue("written offline");
    await expect.poll(() => reopened.evaluate(onDevice)).toBe("[]");
    expect(applications("$.applications[0].status")).toBe("Submitted");
    await first.close();
    await second.close();
  });

  const plannerKey = "gradmeridian.budget-planner.v1";
  const travel = (page: Page) => page.getByRole("spinbutton", { name: "Plan 1 Travel for both people amount" });
  const award = (page: Page) => page.getByRole("combobox", { name: "Plan 1 scholarship", exact: true });
  const planner = (path: string) => sql(`select jsonb_path_query_first(record, '${path}') #>> '{}' from public.owner_record where key = 'planner'`);

  test("protects browser plans before the planner migration", async ({ page }) => {
    test.skip(process.env.OWNER_TEST_BEFORE_PLANNER_MIGRATION !== "1", "Run against the pre-planner local schema.");
    sql(`insert into owner_private.owner (user_id) values ('${owner.id}') on conflict do nothing`);
    await page.goto("/planner");
    await award(page).selectOption("chevening-bangladesh");
    await travel(page).fill("719321");
    const savedBrowser = () => page.evaluate((key) => localStorage.getItem(key), plannerKey);
    await expect.poll(savedBrowser).toContain("719321");
    await signIn(page, owner.email);
    await expect(page).toHaveURL(/\/profile$/);
    await page.goto("/planner");
    await expect(page.getByText("Planner account storage is unavailable.", { exact: false })).toBeVisible();
    await expect(award(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add to my account" })).toHaveCount(0);
    expect(await savedBrowser()).toContain("719321");
    expect(planner("$.first.awardSlug")).toBe("");
  });

  test("imports plans with approval, syncs both slots, and recovers an offline edit", async ({ browser, baseURL }) => {
    const first = await browser.newContext({ baseURL });
    const second = await browser.newContext({ baseURL });
    const laptop = await first.newPage();
    const phone = await second.newPage();
    const secondAward = (page: Page) => page.getByRole("combobox", { name: "Plan 2 scholarship", exact: true });
    const currency = (page: Page) => page.getByRole("textbox", { name: "Plan 1 Travel for both people currency" });
    await laptop.goto("/planner");
    await award(laptop).selectOption("chevening-bangladesh");
    await secondAward(laptop).selectOption("maeci-italian-government-grants");
    await travel(laptop).fill("719324");
    const savedBrowser = () => laptop.evaluate((key) => localStorage.getItem(key), plannerKey);
    await expect.poll(savedBrowser).toContain("719324");
    await signIn(laptop, owner.email);
    await expect(laptop).toHaveURL(/\/profile$/);
    await expect(laptop.getByText(/still holds financial plans/)).toBeVisible();
    expect(planner("$.first.awardSlug")).toBe("");
    await laptop.goto("/planner");
    await expect(award(laptop)).toHaveValue("");

    const download = laptop.waitForEvent("download");
    laptop.once("dialog", async (dialog) => {
      expect(planner("$.first.values.travel.amount")).toBe("719324");
      await dialog.accept();
    });
    await laptop.getByRole("button", { name: "Add to my account" }).click();
    expect(readFileSync(await (await download).path(), "utf8")).toContain("719324");
    await expect(laptop.getByText("Added to your account and removed from this browser.")).toBeVisible();
    expect(await savedBrowser()).toBeNull();

    await signIn(phone, owner.email);
    await expect(phone).toHaveURL(/\/profile$/);
    const html = await second.request.get("/planner");
    expect(html.headers()["cache-control"]).toContain("no-store");
    expect(await html.text()).not.toContain("719324");
    await phone.goto("/planner");
    await expect(travel(phone)).toHaveValue("719324");
    await expect(secondAward(phone)).toHaveValue("maeci-italian-government-grants");
    const food = (page: Page) => page.getByRole("spinbutton", { name: "Plan 2 Food for two amount", exact: true });
    const university = (page: Page) => page.getByRole("combobox", { name: "Plan 2 university", exact: true });
    await expect(food(phone)).toHaveValue("520");
    expect(planner("$.second.values.food")).toBe("");
    await university(phone).selectOption("politecnico-di-milano");
    await expect(food(phone)).toHaveValue("350");
    await expect.poll(() => planner("$.second.universitySlug")).toBe("politecnico-di-milano");
    expect(planner("$.second.values.food")).toBe("");
    await food(phone).fill("425");
    await expect.poll(() => planner("$.second.values.food")).toBe('{"amount": "425"}');
    await laptop.reload();
    await expect(university(laptop)).toHaveValue("politecnico-di-milano");
    await expect(food(laptop)).toHaveValue("425");
    await university(laptop).selectOption("");
    await expect(food(laptop)).toHaveValue("425");
    await currency(phone).fill("EUR");
    await expect.poll(() => planner("$.first.values.travel.currency")).toBe("EUR");
    await travel(laptop).fill("719325");
    await expect.poll(() => planner("$.first.values.travel.amount")).toBe("719325");
    expect(planner("$.first.values.travel.currency")).toBe("EUR");

    await cut(laptop);
    await travel(laptop).fill("719326");
    await expect(laptop.getByText(/They are kept encrypted on this device/)).toBeVisible();
    await laptop.close();
    expect(planner("$.first.values.travel.amount")).toBe("719325");
    const reopened = await first.newPage();
    await reopened.goto("/planner");
    await expect.poll(() => planner("$.first.values.travel.amount")).toBe("719326");
    await expect(travel(reopened)).toHaveValue("719326");
    await expect(currency(reopened)).toHaveValue("EUR");
    expect(await reopened.evaluate((key) => localStorage.getItem(key), plannerKey)).toBeNull();

    await phone.goto("/owner");
    await phone.getByRole("button", { name: "Sign out" }).click();
    await expect(phone.getByRole("button", { name: "Sign in" })).toBeVisible();
    await phone.goto("/planner");
    await expect(award(phone)).toHaveValue("");
    expect(await phone.content()).not.toContain("719326");
    expect(planner("$.first.values.travel.amount")).toBe("719326");
    await first.close();
    await second.close();
  });

  test("removes browser data at sign-out only after a backup is approved", async ({ page }) => {
    const stored = () => page.evaluate(() =>
      ["gradmeridian-applications-v1", "gradmeridian-ielts-v1", "gradmeridian-theme"].map((key) => localStorage.getItem(key)));
    await signIn(page, owner.email);
    await expect(page).toHaveURL(/\/profile$/);
    await page.goto("/owner");
    await page.evaluate(() => {
      localStorage.setItem("gradmeridian-applications-v1", "{\"fictional\":1}");
      localStorage.setItem("gradmeridian-ielts-v1", "{\"fictional\":2}");
      localStorage.setItem("gradmeridian.scholarship-bookmarks", "[\"fictional-award\"]");
      localStorage.setItem("gradmeridian-theme", "dark");
    });
    const remove = page.getByLabel(/then remove this data/);
    await expect(remove).not.toBeChecked();
    await remove.check();
    page.once("dialog", (dialog) => dialog.dismiss());
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByText("Nothing was removed. You are still signed in.")).toBeVisible();
    expect(await stored()).toEqual(["{\"fictional\":1}", "{\"fictional\":2}", "dark"]);

    const downloads: Download[] = [];
    page.on("download", (download) => downloads.push(download));
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    expect(await stored()).toEqual([null, null, "dark"]);
    expect(downloads.map((download) => download.suggestedFilename()))
      .toEqual(["gradmeridian-applications-v1.json", "gradmeridian-bookmarks-v1.json", "gradmeridian-ielts-v1.json"]);
    // An older bookmark list comes out in the form the restore button accepts.
    expect(JSON.parse(readFileSync(await downloads[1].path(), "utf8")))
      .toEqual({ version: 1, scholarships: ["fictional-award"], universities: [], programs: [] });
    expect(await page.evaluate(() => localStorage.getItem("gradmeridian.scholarship-bookmarks"))).toBeNull();
  });

  test("changes the password while signed in", async ({ page }) => {
    const changed = `${password}-changed`;
    await signIn(page, owner.email);
    await expect(page).toHaveURL(/\/profile$/);
    await page.goto("/owner");
    await page.getByLabel("Current password").fill("Wrong-fictional-passphrase");
    await page.getByLabel("New password").fill(changed);
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByText("Current password is incorrect.")).toBeVisible();
    await page.getByLabel("Current password").fill(password);
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByText(/Password changed/)).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    await signIn(page, owner.email, changed);
    await expect(page).toHaveURL(/\/profile$/);
  });

  test("builds no private value or secret key into the app", () => {
    const built = [...files(".next/static"), ...files(".next/server")];
    expect(built.length).toBeGreaterThan(0);
    for (const file of built) {
      const content = readFileSync(file, "utf8");
      for (const value of [secret, owner.email, owner.id, password, serviceKey]) expect(content.includes(value), file).toBe(false);
    }
    for (const file of files(".next/static")) expect(readFileSync(file, "utf8").includes(key), file).toBe(false);
  });
});
