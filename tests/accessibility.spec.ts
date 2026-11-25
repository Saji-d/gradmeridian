import { expect, test } from "@playwright/test";

test("moves keyboard focus into the local application after adding it", async ({ page }) => {
  await page.goto("/applications");
  const name = page.getByRole("textbox", { name: "Application name" });
  await name.fill("Keyboard application");
  await name.press("Enter");
  await expect(page.getByRole("heading", { name: "Keyboard application" })).toBeFocused();
  const requests = await page.request.get("/applications");
  expect(requests.headers()["x-robots-tag"]).toBe("noindex");
  expect(requests.headers()["cache-control"]).toContain("no-store");
});

test("supports narrow mobile keyboard navigation and readable theme text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/ielts");
  const menu = page.getByText("IELTS Academy menu", { exact: true });
  await menu.press("Enter");
  const navigation = page.getByRole("navigation", { name: "Mobile section navigation" });
  await navigation.getByRole("link", { name: "Progress", exact: true }).press("Enter");
  await expect(page.getByRole("heading", { name: "IELTS progress" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Log a session" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const ratios = await page.evaluate(() => {
      const styles = getComputedStyle(document.documentElement);
      function luminance(token: string) {
        const value = styles.getPropertyValue(token).trim().slice(1);
        const rgb = value.length === 3 ? [...value].map((digit) => digit.repeat(2)) : value.match(/../g)!;
        const [r, g, b] = rgb.map((hex) => {
          const s = parseInt(hex, 16) / 255;
          return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      return [["--ink", "--paper"], ["--subtle", "--surface"], ["--primary", "--primary-foreground"]].map(([left, right]) => {
        const a = luminance(left) + 0.05;
        const b = luminance(right) + 0.05;
        return Math.max(a, b) / Math.min(a, b);
      });
    });
    expect(ratios.every((ratio) => ratio >= 4.5)).toBe(true);
  }
});
