import { expect, test } from "@playwright/test";

test("compares browser-local two-person plans without treating unknown costs as zero", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/planner");
  await expect(page.getByRole("heading", { name: "Plan the cost of studying as two" })).toBeVisible();
  await page.getByRole("combobox", { name: "Plan 1 scholarship" }).selectOption("chevening-bangladesh");
  await expect(page.getByRole("heading", { name: "Proof of funds — separate from expenses" }).first()).toBeVisible();
  await expect(page.getByText("Incomplete estimate").first()).toBeVisible();
  await expect(page.getByText(/Travel for both people: amount not verified/).first()).toBeVisible();
  await page.getByRole("spinbutton", { name: "Plan 1 Travel for both people amount" }).fill("1800");
  await page.getByRole("textbox", { name: "Plan 1 Travel for both people currency" }).fill("GBP");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("gradmeridian.budget-planner.v1")))
    .toContain("1800");
  await page.reload();
  await expect(page.getByRole("spinbutton", { name: "Plan 1 Travel for both people amount" })).toHaveValue("1800");
  await expect(page.getByText("Proof of funds — separate from expenses").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole("button", { name: "Clear browser plans" }).click();
  await expect(page.getByRole("combobox", { name: "Plan 1 scholarship" })).toHaveValue("");
});
