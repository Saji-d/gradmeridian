import { devices, expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const profileKey = "gradmeridian-profile";

for (const device of ["Desktop Chrome", "Pixel 7"] as const) {
  test.describe(device, () => {
    const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices[device];
    test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

    test("edits, matches, exports, imports and clears without sending personal data", async ({ page, context }) => {
      const university = "FictionalNetworkSentinelUniversity";
      const imported = "FictionalImportedSentinelUniversity";
      const destination = "AQ";
      const traffic: Promise<string>[] = [];
      context.on("request", (request) => traffic.push(request.allHeaders().then((headers) =>
        [request.method(), request.url(), request.postData() ?? "", JSON.stringify(headers)].join("\n"))));
      const browserLogs: string[] = [];
      page.on("console", (message) => browserLogs.push(message.text()));

      const response = await page.goto("/profile");
      const policy = (await response!.allHeaders())["content-security-policy"];
      expect(policy).toContain("'strict-dynamic'");
      expect(policy).not.toMatch(/unsafe-inline|unsafe-eval/);
      await expect(page.getByText(/visible to anyone who shares this browser/)).toBeVisible();
      const completeness = page.getByRole("progressbar", { name: "Profile completeness" });
      await expect(completeness).toHaveAttribute("value", "0");
      await expect(page.getByLabel("Nationality")).toHaveValue("BD");
      await expect(page.getByLabel("Country of residence")).toHaveValue("BD");
      expect(await page.evaluate((key) => localStorage.getItem(key), profileKey)).toBeNull();
      await page.goto("/my-matches");
      await expect(page.getByText(/No profile is saved in this browser/)).toBeVisible();
      await expect(page.getByRole("article")).toHaveCount(0);
      await page.goto("/profile");
      await page.getByLabel("Nationality").fill("NZ");
      await page.getByLabel("University", { exact: true }).fill(university);
      await page.getByRole("button", { name: "Save profile" }).click();
      await expect(page.getByText("Profile saved.")).toBeVisible();
      await expect(completeness).toHaveAttribute("value", "3");
      await page.reload();
      await expect(page.getByLabel("University", { exact: true })).toHaveValue(university);

      await page.goto("/my-matches");
      const australia = page.getByRole("article").filter({ hasText: "Australia Awards Scholarships in Bangladesh" });
      // Long result lists start short; the rest is one button away.
      const showAll = page.getByRole("button", { name: /^Show all \d+ opportunities$/ });
      await showAll.click();
      const spouseInfo = australia.locator("details").filter({ hasText: "Spouse, visa and costs" });
      await expect(spouseInfo.locator("summary")).toBeVisible();
      await spouseInfo.locator("summary").click();
      await expect(spouseInfo.getByText(/Immigration information only/)).toBeVisible();
      await australia.getByText("Requirements, gaps and documents").click();
      const requirements = australia.locator("details").filter({ hasText: "Requirements, gaps and documents" });
      await expect(requirements.getByText(/Spouse visa/)).toHaveCount(0);
      await expect(australia.getByText(/Route citizenship · not applicable/)).toBeVisible();
      await expect(australia.getByText(/Citizenship and residency ·/)).toHaveCount(0);

      await page.goto("/settings");
      await expect(page.getByLabel("Exclude these countries")).toHaveValue("IN, PK, LK, BT, NP, AF");
      await page.getByLabel("Include only these countries").fill("ZZ");
      await page.getByRole("button", { name: "Save destinations" }).click();
      await expect(page.getByText(/Unknown country code: ZZ/)).toBeVisible();
      await page.getByLabel("Include only these countries").fill(destination);
      await page.getByRole("button", { name: "Save destinations" }).click();
      await expect(page.getByText("Destination preferences saved.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Save destinations" })).toBeFocused();

      const downloaded = page.waitForEvent("download");
      await page.getByRole("button", { name: "Download JSON" }).click();
      const download = await downloaded;
      expect(download.suggestedFilename()).toBe("gradmeridian-profile.json");
      const exported = JSON.parse(await readFile(await download.path(), "utf8"));
      expect(exported).toMatchObject({
        version: 2, profile: { university, nationality: "NZ" }, preferences: { includedCountries: [destination] },
      });

      await page.goto("/my-matches");
      await expect(page.getByText("No opportunities match your destination settings.")).toBeVisible();
      await page.getByLabel("Sort opportunities").selectOption("recent");
      await expect(page).toHaveURL(/\/my-matches$/);
      await page.getByRole("link", { name: "Edit profile" }).click();
      await page.getByText("Import profile JSON", { exact: true }).click();
      const file = page.getByLabel("Profile JSON file");
      await file.setInputFiles({
        name: "fictional-invalid.json", mimeType: "application/json", buffer: Buffer.from('{"version":99}'),
      });
      await expect(page.getByText(/Choose a valid version 1/)).toBeVisible();
      await expect(page.getByLabel("University", { exact: true })).toHaveValue(university);
      await file.setInputFiles({
        name: "fictional-profile.json", mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify({ version: 1, profile: { university: imported, nationality: "BD" }, preferences: {} })),
      });
      await expect(page.getByText("Profile imported.")).toBeVisible();
      await expect(page.getByLabel("University", { exact: true })).toHaveValue(imported);
      await expect(page.getByText("Australia Awards Bangladesh", { exact: true })).toBeVisible();
      await page.goto("/my-matches");
      await showAll.click();
      await expect(australia).toBeVisible();
      await australia.getByText("Requirements, gaps and documents").click();
      await expect(australia.getByText(/Citizenship and residency ·/)).toBeVisible();
      await page.goto("/settings");
      page.once("dialog", (dialog) => dialog.dismiss());
      await page.getByRole("button", { name: "Clear profile data" }).click();
      expect(await page.evaluate((key) => localStorage.getItem(key), profileKey)).toContain(imported);
      page.once("dialog", (dialog) => dialog.accept());
      await page.getByRole("button", { name: "Clear profile data" }).click();
      await expect(page.getByText("Profile and destination preferences cleared.")).toBeVisible();
      await page.goto("/profile");
      await expect(page.getByLabel("University", { exact: true })).toHaveValue("");
      expect(await page.evaluate((key) => localStorage.getItem(key), profileKey)).toBeNull();

      await page.waitForLoadState("networkidle");
      const requests = await Promise.all(traffic);
      expect(requests.length).toBeGreaterThan(0);
      for (const request of requests) {
        expect(request).toMatch(/^GET\n/);
        expect(request).not.toMatch(/FictionalNetworkSentinel|FictionalImportedSentinel|gradmeridian-profile|includedCountries|nationality|\bAQ\b/);
      }
      expect(browserLogs.filter((line) => line.includes("Content Security Policy"))).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
      expect(browserLogs.join("\n")).not.toMatch(/FictionalNetworkSentinel|FictionalImportedSentinel/);
    });
  });
}

test("reports corrupt storage and failed writes without losing the draft", async ({ page }) => {
  await page.addInitScript((key) => {
    localStorage.setItem(key, "invalid JSON");
    Storage.prototype.setItem = () => { throw new DOMException("Fixture quota", "QuotaExceededError"); };
  }, profileKey);
  await page.goto("/profile");
  await expect(page.getByText(/saved profile is invalid/)).toBeVisible();
  const university = page.getByLabel("University", { exact: true });
  await university.fill("Fictional Quota University");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText(/Could not save/)).toBeVisible();
  await expect(university).toHaveValue("Fictional Quota University");
  expect(await page.evaluate((key) => localStorage.getItem(key), profileKey)).toBe("invalid JSON");
});

test("reports blocked storage and still opens the public workspace", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() { throw new DOMException("Fixture storage block", "SecurityError"); },
    });
  });
  await page.goto("/my-matches");
  await expect(page.getByText(/Browser storage is blocked/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "My Matches" })).toBeVisible();
});

test("former sign-in and server export routes are unavailable", async ({ request }) => {
  expect((await request.get("/sign-in")).status()).toBe(404);
  expect((await request.get("/settings/export")).status()).toBe(404);
});

test.describe("JavaScript unavailable", () => {
  test.use({ javaScriptEnabled: false });

  test("renders public headings without a native profile submission path", async ({ page }) => {
    for (const [path, heading] of [["/profile", "Profile"], ["/settings", "Settings"]]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
      await expect(page.locator("form, input[type=file]")).toHaveCount(0);
    }
  });
});
