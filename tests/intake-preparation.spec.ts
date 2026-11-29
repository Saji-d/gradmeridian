import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  test(`prepares and saves a closed award at ${width}px`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/scholarships");
    await page.getByRole("link", { name: "2028 Intake Preparation" }).click();
    await expect(page.getByRole("heading", { name: "2028 Intake Preparation" })).toBeVisible();
    await expect(page.getByText("October through December 2027.")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    await page.goto("/scholarships?prepare=2028&q=chevening");
    await expect(page.getByText("Catalogue cycle: 2027/28", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: /Chevening Scholarships/ }).click();
    const preparation = page.locator("#intake-preparation");
    await page.getByRole("tab", { name: "2028 prep" }).click();
    if (process.env.OWNER_TEST_INTAKE !== "1") await expect(preparation.getByText("Tentative 2028 window.")).toBeVisible();
    await expect(preparation.getByText("September or October 2027", { exact: true })).toBeVisible();
    const bookmark = page.getByRole("button", { name: /Bookmark Chevening/ });
    await bookmark.click();
    await expect(bookmark).toHaveAttribute("aria-pressed", "true");

    await page.goto("/bookmarks");
    await expect(page.getByRole("article").getByRole("link", { name: "Chevening Scholarships" })).toBeVisible();
    if (process.env.OWNER_TEST_INTAKE !== "1") await expect(page.getByText("No unread updates for your bookmarks.")).toBeVisible();
    const anonymous = await request.get("/bookmarks");
    expect(await anonymous.text()).not.toContain('"scholarships":["chevening-bangladesh"]');
  });
}

test("keeps a reviewed cycle read only in the guest browser that dismissed it", async ({ page, browser, baseURL }) => {
  test.skip(process.env.OWNER_TEST_INTAKE !== "1", "Requires the disposable intake announcement fixture.");
  await page.goto("/scholarships/chevening-bangladesh");
  const preparation = page.locator("#intake-preparation");
  await page.getByRole("tab", { name: "2028 prep" }).click();
  await expect(preparation.getByText("Official 2028 application window published.")).toBeVisible();
  await expect(preparation.getByText("Tentative 2028 window.")).toHaveCount(0);
  await page.getByRole("button", { name: /Bookmark Chevening/ }).click();
  await page.goto("/bookmarks");
  const mark = page.getByRole("button", { name: /mark .* synthetic intake update as read/i });
  await expect(mark).toBeVisible();
  await mark.click();
  await page.reload();
  await expect(mark).toHaveCount(0);

  const anotherGuest = await browser.newContext({ baseURL });
  try {
    const other = await anotherGuest.newPage();
    await other.goto("/scholarships/chevening-bangladesh");
    await other.getByRole("button", { name: /Bookmark Chevening/ }).click();
    await other.goto("/bookmarks");
    await expect(other.getByRole("button", { name: /mark .* synthetic intake update as read/i })).toBeVisible();
  } finally { await anotherGuest.close(); }
});
