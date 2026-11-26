import { expect, test } from "@playwright/test";

test("shows key facts on each scholarship and filters from chips and the deadline strip", async ({ page }) => {
  await page.goto("/scholarships");
  const first = page.getByRole("article").first();
  for (const label of ["Funding", "Tuition covered", "Bangladeshi applicants", "Application fee", "Sources checked"]) {
    await expect(first.getByText(label, { exact: true })).toBeVisible();
  }
  // Unknown costs are never shown as free.
  await expect(first.getByText(/\bfree\b/i)).toHaveCount(0);

  const quick = page.getByRole("navigation", { name: "Quick filters" });
  await quick.getByRole("link", { name: "Fully funded" }).click();
  await expect(page).toHaveURL(/funding=full/);
  await expect(quick.getByRole("link", { name: "Fully funded" })).toHaveAttribute("aria-current", "true");
  await page.getByRole("link", { name: /Remove filter Funding/ }).click();
  await expect(page).not.toHaveURL(/funding=/);

  const month = page.getByRole("region", { name: "Deadlines in the next 12 months" }).getByRole("link").first();
  const count = Number((await month.getAttribute("aria-label"))!.match(/: (\d+)/)![1]);
  await month.click();
  await expect(page).toHaveURL(/month=\d{4}-\d{2}/);
  await expect(page.getByRole("heading", { name: new RegExp(`^${count} scholarships?$`) })).toBeVisible();
});

test("jumps to a record from the keyboard and never overflows a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/scholarships");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.keyboard.press("Control+k");
  const input = page.getByRole("combobox", { name: "Jump to" });
  await expect(input).toBeFocused();
  await input.fill("development related");
  await expect(page.getByRole("option").first()).toContainText("Development-Related");
  await input.press("Enter");
  await expect(page).toHaveURL(/\/scholarships\/daad/);
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("heading", { name: "Spouse, visa and costs" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
