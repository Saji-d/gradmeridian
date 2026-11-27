import { expect, test } from "@playwright/test";

test("compares spouse rules, filters strictly and links them from scholarships", async ({ page }) => {
  await page.goto("/family");
  await expect(page.getByRole("heading", { name: "Moving with a spouse" })).toBeVisible();
  const all = await page.getByRole("article").count();
  expect(all).toBeGreaterThan(5);
  const finland = page.locator("#FI");
  await expect(finland.getByText("Passed, not in force.", { exact: false })).toBeVisible();
  await expect(finland.locator(".workspace-notice").filter({ hasText: "Effective date not confirmed." })).toBeVisible();
  for (const code of ["AU", "GB"]) {
    await expect(page.locator(`#${code}`).getByText("Not for most master’s students", { exact: true })).toBeVisible();
  }
  await page.getByRole("navigation", { name: "Spouse filters" }).getByRole("link", { name: "Spouse can come" }).click();
  await expect(page).toHaveURL(/join=yes/);
  await expect(page.getByText("No spouse visa for master’s students")).toHaveCount(0);
  await expect(page.getByText("Not for most master’s students")).toHaveCount(0);
  await expect(page.getByText("Spouse visa not confirmed")).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/family");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const germany = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Germany" }) });
  await expect(germany.getByText("Conditions and restrictions")).toBeVisible();
  await germany.getByText("Rules, money, statistics and sources").click();
  await expect(germany.getByText("Proof of funds (money to show, not money spent)")).toBeVisible();
  await expect(germany.getByText("not a personal probability", { exact: false })).toBeVisible();
  const statistics = germany.getByRole("region", { name: "Visa statistics" });
  await expect(statistics.getByRole("table", { name: "Student and dependant visa outcomes by category, nationality and period" })).toBeVisible();
  const germany2022 = statistics.getByRole("row").filter({ hasText: /Bangladeshi nationality.*2022/ });
  await expect(germany2022.getByText("Approved/issued: 1,209")).toBeVisible();
  await expect(germany2022.getByText("Decision sample unavailable")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(await statistics.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);

  await page.goto("/scholarships?country=DE");
  await expect(page.getByRole("article").first().getByText(/Spouse (can apply|allowed|visa)/)).toBeVisible();
  await page.getByRole("article").first().getByRole("link").first().click();
  await expect(page.getByRole("heading", { name: "Spouse, visa and costs" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
