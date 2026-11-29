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
  await page.getByRole("tab", { name: "Spouse & visa" }).click();
  await expect(page.getByRole("heading", { name: "Spouse, visa and costs" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("shows Canada work permit conditions and the correct proof of funds in a Canada planner", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/family#CA");
  const canada = page.locator("#CA");
  await canada.getByText("Rules, money, statistics and sources").click();
  await expect(canada.getByText(/lower end of a stated duration range/)).toBeVisible();
  await expect(canada.locator(".visa-money").getByText(/CAD 29,192/)).toBeVisible();
  await expect(canada.locator(".visa-money").getByText(/CAD 34,814/)).toBeVisible();
  await page.goto("/planner");
  await page.getByLabel("Plan 1 scholarship").selectOption("mccall-macbain-scholars");
  await page.getByLabel("Plan 1 university", { exact: true }).selectOption("mcgill-university");
  const proof = page.locator(".planner-proof");
  await expect(proof.getByText(/CAD 34,814/)).toBeVisible();
  await expect(proof.getByText(/CAD 29,192/)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Estimated funding gap" }).first()).toBeVisible();
  await expect(page.getByText("Incomplete estimate").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
