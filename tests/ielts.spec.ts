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

test("completes pathway steps and opens free official practice", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ielts");
  await page.getByRole("link", { name: "Open the learning pathway" }).click();
  await expect(page.getByRole("heading", { name: "IELTS learning pathway" })).toBeVisible();
  await expect(page.getByText("0 of 6 steps complete")).toBeVisible();
  const baseline = page.getByRole("checkbox", { name: "Mark set a baseline complete" });
  await baseline.check();
  await expect(page.getByText("1 of 6 steps complete")).toBeVisible();
  await page.reload();
  await expect(baseline).toBeChecked();
  await baseline.uncheck();
  await expect(page.getByText("0 of 6 steps complete")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole("link", { name: "Choose a free official practice test" }).click();
  await expect(page.getByRole("link", { name: "British Council IELTS Academic practice tests" })).toBeVisible();
  await expect(page.getByRole("link", { name: "IELTS Academic official sample tasks" })).toBeVisible();
});

test("shows three study levels for each skill and reveals language exercise feedback", async ({ page }) => {
  await page.goto("/ielts/pathway");
  for (const skill of ["Listening", "Academic Reading", "Academic Writing", "Speaking"]) {
    const course = page.locator("article").filter({ has: page.getByRole("heading", { name: `${skill} course`, exact: true }) });
    await course.getByText("Beginner to advanced").click();
    for (const level of ["Beginner", "Intermediate", "Advanced"]) {
      await expect(course.getByText(level, { exact: true })).toBeVisible();
    }
  }
  await page.getByRole("link", { name: "Watch official IELTS preparation videos" }).click();
  await expect(page.getByRole("link", { name: "IELTS Prepare by IDP video lessons" }))
    .toHaveAttribute("href", "https://ielts.idp.com/page/vodcast-ielts-prepare-by-idp");

  await page.goto("/ielts/vocabulary");
  await expect(page.getByText("Use ‘by £5’", { exact: false })).toBeHidden();
  await page.getByText("Review exercise 1", { exact: true }).click();
  await expect(page.getByText("Use ‘by £5’", { exact: false })).toBeVisible();
});

test("times an unofficial Writing mock and saves both drafts", async ({ page }) => {
  await page.clock.install();
  await page.goto("/ielts/mock-tests");
  await page.getByText("Academic Writing mock · 60 minutes", { exact: true }).click();
  await expect(page.getByLabel("Task 1 · Student travel response")).toBeHidden();
  await page.getByRole("button", { name: "Start 60-minute timer" }).click();
  await page.getByLabel("Task 1 · Student travel response").fill("Bus overtook the car.");
  await page.getByLabel("Task 2 · Public study spaces response").fill("Local demand should guide the budget.");
  await page.clock.fastForward(60 * 60 * 1000);
  await expect(page.getByRole("timer")).toHaveText("0:00");
  await page.getByRole("button", { name: "Save mock drafts" }).click();
  await page.getByRole("button", { name: "Log Writing mock" }).click();
  await expect(page.getByText("Writing mock added to progress.")).toBeVisible();
  await page.reload();
  await page.getByText("Academic Writing mock · 60 minutes", { exact: true }).click();
  await page.getByRole("button", { name: "Start 60-minute timer" }).click();
  await expect(page.getByLabel("Task 1 · Student travel response")).toHaveValue("Bus overtook the car.");
  await expect(page.getByLabel("Task 2 · Public study spaces response")).toHaveValue("Local demand should guide the budget.");
});

test("runs a three-part Speaking mock and logs a review without a band", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  await page.goto("/ielts/mock-tests");
  await page.getByText("Speaking mock · 11–14 minutes", { exact: true }).click();
  await page.getByRole("button", { name: "Start 14-minute timer" }).click();
  await expect(page.getByRole("heading", { name: /^Part 1/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Part 2/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Part 3/ })).toBeVisible();
  await page.clock.fastForward(11 * 60 * 1000);
  await expect(page.getByRole("timer")).toHaveText("3:00");
  await page.getByRole("button", { name: "Log Speaking mock" }).click();
  await expect(page.getByText("Speaking mock added to progress.")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.goto("/ielts/progress");
  await expect(page.getByText("Unofficial Speaking mock")).toBeVisible();
  const [session] = await page.evaluate(() => JSON.parse(localStorage.getItem("gradmeridian-ielts-v1")!).sessions);
  expect(session).toMatchObject({ skill: "speaking", minutes: 11, kind: "self-assessment" });
  expect(session).not.toHaveProperty("band");
});
