import { expect, test } from "@playwright/test";

test("takes and scores the full Reading mock, keeps answers across passages and saves progress", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ielts/mock-tests");
  await page.getByRole("link", { name: "Academic Reading mock · 60 minutes" }).click();
  await expect(page.getByRole("heading", { name: "Academic Reading mock" })).toBeVisible();
  await expect(page.getByText(/Original, unofficial IELTS Academic practice/)).toBeVisible();
  await page.getByRole("button", { name: "Start 60-minute mock" }).click();
  await expect(page.getByRole("timer")).toHaveText(/^(60:00|59:[0-5]\d)$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByLabel(/^1\. The library’s complaints/).selectOption("True");
  await page.getByLabel(/^11\. Borrowers choosing/).fill("  FEE  ");
  await page.getByRole("button", { name: "Passage 2", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Passage 2 · Recording the shade of a street" })).toBeFocused();
  await page.getByRole("button", { name: "Passage 3", exact: true }).click();
  await expect(page.getByLabel(/^40\. The writer says/)).toBeVisible();
  await page.getByRole("button", { name: "Passage 1", exact: true }).click();
  await expect(page.getByLabel(/^1\. The library’s complaints/)).toHaveValue("True");
  await page.getByRole("button", { name: "Submit answers" }).click();
  await expect(page.getByText("2 out of 40 correct.", { exact: true })).toBeVisible();
  await page.getByText("Passage 1 · The life of a borrowed tool · Answer explanations").click();
  await expect(page.getByText("Your answer: True. Correct answer: True.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Save result to progress" }).click();
  await expect(page.getByRole("button", { name: "Save result to progress" })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole("link", { name: "View IELTS progress" }).click();
  await expect(page).toHaveURL(/\/ielts\/progress$/);
  await page.reload();
  await expect(page.getByText("Unofficial Academic Reading mock")).toBeVisible();
  await expect(page.getByText(/2\/40 correct/).first()).toBeVisible();
});

test("locks an expired Reading mock and exposes the raw result", async ({ page }) => {
  await page.clock.install();
  await page.goto("/ielts/mock-tests/reading");
  await page.getByRole("button", { name: "Start 60-minute mock" }).click();
  await page.clock.fastForward(60 * 60_000 + 1_000);
  await expect(page.getByText("Time is up. 0 out of 40 correct.", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit answers" })).toHaveCount(0);
});

test("plays the original Listening recording and reviews each part after submission", async ({ page }) => {
  await page.goto("/ielts/listening");
  await page.getByRole("link", { name: "Take the full-length listening mock" }).click();
  await page.getByRole("button", { name: "Start 30-minute mock" }).click();
  await expect(page.getByText("Recording · Part 1 of 4")).toBeVisible();
  const audio = page.locator("audio").first();
  expect(await audio.evaluate((element: HTMLAudioElement) => element.paused)).toBe(false);
  expect(await audio.evaluate((element: HTMLAudioElement) => element.duration)).toBeCloseTo(1800, 0);
  await page.getByLabel(/^3\. Price/).fill("18");
  await page.getByRole("button", { name: "Part 4", exact: true }).click();
  await expect(page.getByLabel(/^40\. A ___ shows/)).toBeVisible();
  await expect(page.getByText("Transcript", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Submit answers" }).click();
  expect(await audio.evaluate((element: HTMLAudioElement) => element.paused)).toBe(true);
  await expect(page.getByText("1 out of 40 correct.", { exact: true })).toBeVisible();
  await page.getByText("Part 1 · A community kitchen booking · Answer explanations").click();
  await page.getByText("Transcript", { exact: true }).first().click();
  await expect(page.getByText(/The price for this workshop is eighteen pounds/).first()).toBeVisible();
  await page.getByRole("button", { name: "Save result to progress" }).click();
  await expect(page.getByText("Result added to progress.")).toBeVisible();
});
