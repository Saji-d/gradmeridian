import { expect, test } from "@playwright/test";

test("saves a draft and logs a reading exercise", async ({ page }) => {
  await page.goto("/ielts/writing");
  await page.getByLabel("Your draft").fill("Visitor numbers rose overall.");
  await expect(page.getByText("4 words", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Saved in this browser.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Your draft")).toHaveValue("Visitor numbers rose overall.");

  await page.goto("/ielts/reading");
  await page.getByLabel("Which description best captures the passage?").selectOption("A trial lending service and its possible expansion");
  await page.getByLabel("The library has decided", { exact: false }).selectOption("False");
  await page.getByRole("button", { name: "Check answers" }).click();
  await expect(page.getByText("2 out of 2 correct")).toBeVisible();
  await page.getByRole("button", { name: "Save result to progress" }).click();
  await page.goto("/ielts/progress");
  await expect(page.getByRole("meter", { name: "reading accuracy" })).toHaveAttribute("value", "2");
});

test("saves a mobile study plan and completes a dated task", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ielts/study-plan");
  await page.getByLabel("Start date").fill("2026-12-01");
  await page.getByLabel("Target band").fill("7");
  await page.getByRole("button", { name: "Save plan" }).click();
  await page.getByRole("checkbox").first().check();
  await page.reload();
  await expect(page.getByText("Week 1 · 1 of 4 complete")).toBeVisible();
  await expect(page.getByRole("checkbox").first()).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
