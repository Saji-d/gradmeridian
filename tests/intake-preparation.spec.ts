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
    await page.getByRole("link", { name: /Chevening.*Bangladesh/ }).click();
    const preparation = page.locator("#intake-preparation");
    await expect(preparation.getByText("Tentative 2028 window.")).toBeVisible();
    await expect(preparation.getByText("September or October 2027", { exact: true })).toBeVisible();
    const bookmark = page.getByRole("button", { name: /Bookmark Chevening/ });
    await bookmark.click();
    await expect(bookmark).toHaveAttribute("aria-pressed", "true");

    await page.goto("/bookmarks");
    await expect(page.getByRole("link", { name: /Chevening.*Bangladesh/ })).toBeVisible();
    await expect(page.getByText("No unread updates for your bookmarks.")).toBeVisible();
    const anonymous = await request.get("/bookmarks");
    expect(await anonymous.text()).not.toContain('"scholarships":["chevening-bangladesh"]');
  });
}
