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

test("prefills sourced estimates on mobile while retaining saved edits and blanks", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/planner");
  await page.getByRole("combobox", { name: "Plan 1 scholarship" }).selectOption("maeci-italian-government-grants");
  const university = page.getByRole("combobox", { name: "Plan 1 university", exact: true });
  const food = page.getByRole("spinbutton", { name: "Plan 1 Food for two amount" });
  await expect(food).toHaveValue("520");
  const foodGroup = page.getByRole("group", { name: "Food for two", exact: true });
  await expect(foodGroup.getByText(/60 × 2 × 52 ÷ 12/)).toBeVisible();
  await expect(foodGroup.getByRole("link", { name: "Evidence source" })).toHaveAttribute("href", /unibo\.it/);
  await expect(foodGroup.getByText(/checked Nov 27, 2026/)).toBeVisible();
  await university.selectOption("politecnico-di-milano");
  await expect(food).toHaveValue("350");
  await food.fill("425");
  const bus = page.getByRole("spinbutton", { name: "Plan 1 Local transport for two amount" });
  await expect(bus).toHaveValue("50");
  await bus.fill("");
  await university.selectOption("");
  await expect(food).toHaveValue("425");
  await expect(bus).toHaveValue("");
  await page.reload();
  await expect(food).toHaveValue("425");
  await expect(bus).toHaveValue("");
  await expect(page.getByRole("spinbutton", { name: "Plan 1 Travel for both people amount" })).toHaveValue("");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("keeps an older combined living entry without counting overlapping estimates", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("gradmeridian.budget-planner.v1", JSON.stringify([
    { awardSlug: "maeci-italian-government-grants", months: "12", values: {
      living: { amount: "333", currency: "EUR", period: "monthly", confirmed: false },
    } },
    { awardSlug: "", months: "", values: {} },
  ])));
  await page.goto("/planner");
  await expect(page.getByRole("spinbutton", { name: "Plan 1 Living costs for two amount" })).toHaveValue("333");
  await expect(page.getByRole("spinbutton", { name: "Plan 1 Food for two amount" })).toHaveCount(0);
  await expect(page.getByRole("spinbutton", { name: "Plan 1 Local transport for two amount" })).toHaveCount(0);
  await expect(page.getByRole("spinbutton", { name: "Plan 1 Other living costs for two amount" })).toHaveCount(0);
});
