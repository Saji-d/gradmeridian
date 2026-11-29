import { expect, test } from "@playwright/test";
import scholarshipSeed from "../data/seeds/scholarships.json";
import { pageSize } from "../src/lib/scholarship-search";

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
  expect(response?.headers()["permissions-policy"]).toContain("microphone=(self)");
  await expect(page.getByRole("heading", { name: "Your 2028 journey" })).toBeVisible();

  await page.getByRole("button", { name: "Switch color theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const reloaded = await page.reload();
  const reloadPolicy = reloaded?.headers()["content-security-policy"];
  expect(reloadPolicy).toMatch(/'nonce-[^']+'/);
  expect(reloadPolicy).not.toBe(policy);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.getByRole("link", { name: "Explore scholarships" }).click();
  await page.getByRole("textbox", { name: "Search" }).fill("daad");
  await page.getByRole("combobox", { name: "Destination", exact: true }).selectOption("DE");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/country=DE/);
  await page.getByRole("link", { name: /Development-Related Postgraduate Courses/ }).click();
  await page.getByRole("tab", { name: "Verification" }).click();
  await expect(page.getByRole("heading", { name: "Verification gaps" })).toBeVisible();
  const sources = page.locator("details#verification");
  await expect(sources.getByRole("heading", { name: "Sources" })).toBeHidden();
  await sources.locator("summary").click();
  await expect(sources.getByRole("heading", { name: "Sources" })).toBeVisible();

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

test("resolves the application route map and returns 404 for unknown entries", async ({ request }) => {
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
  await page.getByRole("link", { name: "Clear all filters" }).click();
  await expect(page.getByRole("textbox", { name: "Search" })).toHaveValue("");
  await expect(page.getByRole("article").first()).toBeVisible();
});

test("shares filter and pagination state and connects country profiles", async ({ page }) => {
  await page.goto("/scholarships?sort=country&page=2");
  await expect(page.getByLabel("Sort by")).toHaveValue("country");
  const pageCount = Math.ceil(scholarshipSeed.items.length / pageSize);
  await expect(page.getByText(`Page 2 of ${pageCount}`, { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Next page" }).click();
  await expect(page).toHaveURL(/sort=country&page=3/);
  await expect(page.getByText(`Page 3 of ${pageCount}`, { exact: true })).toBeVisible();
  await page.getByText("Provider and verification").click();
  await page.getByLabel("Provider type").selectOption("university");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/type=university/);
  expect(new URL(page.url()).searchParams.has("page")).toBe(false);
  await expect(page.getByLabel("Provider type")).toHaveValue("university");

  await page.goto("/countries/germany");
  await expect(page.getByRole("heading", { name: "Scholarships in Germany" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Development-Related Postgraduate Courses/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Official student visa guidance" })).toBeVisible();
  await page.getByRole("link", { name: "Explore scholarships for this destination" }).click();
  await expect(page.getByRole("combobox", { name: "Destination", exact: true })).toHaveValue("DE");
});

test("keeps bookmarks across reloads and compares saved scholarships", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/scholarships/daad-epos");
  await page.evaluate(() => localStorage.setItem("gradmeridian.scholarship-bookmarks", "{invalid"));
  await page.reload();
  const bookmark = page.getByRole("button", { name: /Bookmark Development-Related/ });
  await expect(bookmark).toHaveAttribute("aria-pressed", "false");
  await bookmark.press("Enter");
  await expect(page.getByRole("button", { name: /Bookmark Development-Related/ })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/scholarships/eth-zurich-esop");
  await page.getByRole("button", { name: /Bookmark.*ESOP/ }).click();
  await page.goto("/bookmarks");
  await page.reload();
  await expect(page.getByRole("link", { name: /Development-Related/ })).toBeVisible();
  await page.getByRole("link", { name: "Compare saved scholarships" }).click();
  await page.getByRole("checkbox", { name: /Compare Development-Related/ }).check();
  await page.getByRole("checkbox", { name: /Compare.*ESOP/ }).check();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "Tuition coverage" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole("button", { name: /Bookmark.*ESOP/ }).click();
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.getByText("Save one more scholarship to compare.")).toBeVisible();
});

test("keeps filter controls, mobile menu and unsaved drafts honest", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/programs?country=FI&discipline=Cybersecurity");
  await page.getByText("Study Abroad menu", { exact: true }).click();
  const menu = page.getByRole("navigation", { name: "Mobile section navigation" });
  await menu.getByRole("link", { name: "Programs" }).click();
  await expect(page).toHaveURL(/\/programs$/);
  await page.getByRole("button", { name: "Filter", exact: true }).press("Enter");
  await expect(page.getByLabel("Country")).toBeVisible();
  await expect(page.getByLabel("Country")).toHaveValue("");
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Country")).toBeHidden();
  await expect(menu).toBeHidden();
  await page.getByText("Study Abroad menu", { exact: true }).click();
  await menu.getByRole("link", { name: "Programs" }).click();
  await expect(menu).toBeHidden();

  await page.goto("/calendar");
  const bar = await page.locator(".mobile-nav").boundingBox();
  expect(bar!.height).toBeLessThan(80);

  await page.goto("/ielts/writing");
  await page.getByLabel("Your draft").fill("Unsaved words");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByText("IELTS Academy menu", { exact: true }).click();
  await menu.getByRole("link", { name: "Reading" }).click();
  await expect(page).toHaveURL(/\/ielts\/writing$/);
  await expect(page.getByLabel("Your draft")).toHaveValue("Unsaved words");

  await page.goto("/scholarships?q=&country=SE&funding=&sort=deadline");
  await expect(page).toHaveURL(/\/scholarships\?country=SE&sort=deadline$/);
});

test("keeps filter actions reachable while the mobile sheet scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 540 });
  await page.goto("/scholarships");
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  const sheet = page.getByRole("complementary", { name: "Filters" });
  for (const group of ["Funding", "Eligibility", "Spouse", "Deadlines", "Provider and verification"]) {
    await sheet.getByText(group, { exact: true }).click();
  }
  await expect(sheet.getByRole("link", { name: "Spouse can come", exact: true })).toHaveCount(0);
  await sheet.getByRole("combobox", { name: "Spouse visa", exact: true }).selectOption("join");
  await sheet.locator(".sheet-content").evaluate((content) => { content.scrollTop = content.scrollHeight; });
  expect(await sheet.locator(".sheet-content").evaluate((content) => content.scrollTop)).toBeGreaterThan(0);
  const apply = sheet.getByRole("button", { name: "Apply filters" });
  await expect(apply).toBeInViewport({ ratio: 1 });
  await expect(sheet.getByRole("link", { name: "Clear filters", exact: true })).toBeInViewport({ ratio: 1 });
  await apply.click();
  await expect(page).toHaveURL(/spouse=join/);
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await sheet.getByRole("link", { name: "Clear filters", exact: true }).click();
  await expect(page).toHaveURL(/\/scholarships$/);
});
