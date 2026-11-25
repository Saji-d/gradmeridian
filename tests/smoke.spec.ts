import { expect, test } from "@playwright/test";

test("browses verified data, filters, theme and IELTS from the production build", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && message.text().includes("Content Security Policy")) errors.push(message.text());
  });
  const response = await page.goto("/");
  const policy = response?.headers()["content-security-policy"];
  expect(policy).toContain("frame-ancestors 'none'");
  expect(policy).toContain("'strict-dynamic'");
  expect(policy).not.toMatch(/unsafe-(inline|eval)/);
  const nonce = policy?.match(/'nonce-([^']+)'/)?.[1];
  expect(nonce).toBeTruthy();
  expect(await page.locator("head script").first().evaluate((script: HTMLScriptElement) => script.nonce)).toBe(nonce);
  expect(response?.headers()["permissions-policy"]).toContain("microphone=()");
  await expect(page.getByRole("heading", { name: "Your world of academic opportunities." })).toBeVisible();

  await page.getByRole("button", { name: "Switch color theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const reloaded = await page.reload();
  const reloadPolicy = reloaded?.headers()["content-security-policy"];
  expect(reloadPolicy).toMatch(/'nonce-[^']+'/);
  expect(reloadPolicy).not.toBe(policy);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.getByRole("link", { name: "Explore scholarships" }).click();
  await page.getByRole("textbox", { name: "Search" }).fill("daad");
  await page.getByLabel("Destination").selectOption("DE");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/country=DE/);
  await page.getByRole("link", { name: /Development-Related Postgraduate Courses/ }).click();
  await expect(page.getByRole("heading", { name: "Verification gaps" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sources" })).toBeVisible();

  await page.getByRole("navigation", { name: "Product modules" }).getByRole("link", { name: "IELTS Academy" }).click();
  await page.getByRole("navigation", { name: "IELTS navigation" }).getByRole("link", { name: "Listening" }).click();
  await expect(page.getByRole("heading", { name: "Question types" })).toBeVisible();

  const missing = await page.goto("/scholarships/does-not-exist");
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("keeps mobile navigation operable and administration unavailable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ielts");
  const skipLink = page.getByRole("link", { name: "Skip to content" });
  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.getByText("IELTS Academy menu", { exact: true }).press("Enter");
  await page.getByRole("navigation", { name: "Mobile section navigation" }).getByRole("link", { name: "Resources" }).click();
  await expect(page.getByRole("heading", { name: "Resource library" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  const response = await page.goto("/admin/workers");
  expect(response?.headers()["x-robots-tag"]).toBe("noindex");
  expect(response?.headers()["cache-control"]).toContain("no-store");
  await expect(page.getByText("Administration is unavailable in this release.")).toBeVisible();
});

test("resolves the Phase 1 route map and returns 404 for unknown entries", async ({ request }) => {
  const routes = [
    "/countries", "/countries/germany", "/universities", "/universities/university-of-bonn",
    "/programs", "/programs/university-of-bonn-computer-science-msc",
    "/compare", "/my-matches", "/applications", "/applications/example", "/documents",
    "/calendar", "/bookmarks", "/notifications", "/profile", "/settings",
    "/ielts", "/ielts/listening", "/ielts/reading", "/ielts/writing", "/ielts/speaking",
    "/ielts/vocabulary", "/ielts/grammar", "/ielts/pronunciation", "/ielts/resources",
    "/ielts/mock-tests", "/ielts/ai-tools", "/ielts/study-plan", "/ielts/progress",
    "/admin", "/admin/sources", "/admin/workers", "/admin/review", "/admin/resources", "/admin/usage",
  ];
  for (const route of routes) expect((await request.get(route)).status(), route).toBe(200);
  for (const route of ["/countries/missing", "/ielts/missing", "/missing"]) {
    expect((await request.get(route)).status(), route).toBe(404);
  }
});

test("shows and clears an empty scholarship search", async ({ page }) => {
  await page.goto("/scholarships?q=unmatched-search-term");
  await expect(page.getByText(/No scholarships match these filters/)).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page.getByRole("textbox", { name: "Search" })).toHaveValue("");
  await expect(page.getByRole("link", { name: /Development-Related Postgraduate Courses/ })).toBeVisible();
});
