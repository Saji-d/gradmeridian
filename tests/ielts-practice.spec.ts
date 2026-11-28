import { expect, test } from "@playwright/test";

test("loads original listening audio and clears feedback when switching exercises", async ({ page }) => {
  await page.goto("/ielts/listening");
  await page.getByLabel("Practice exercise").selectOption({ label: "Repair café announcement" });
  const audio = page.getByLabel("Audio for Repair café announcement");
  await expect(audio).toHaveAttribute("src", "/ielts/audio/repair-cafe.mp3");
  await audio.evaluate((element: HTMLAudioElement) => { element.preload = "metadata"; element.load(); });
  await expect.poll(() => audio.evaluate((element: HTMLAudioElement) => element.duration)).toBeGreaterThan(10);
  await page.getByLabel("Where will the event take place?").selectOption("The sports hall");
  await page.getByLabel("What item will the volunteers turn away?").selectOption("A phone");
  await page.getByLabel("Which bookings start later?").selectOption("Afternoon");
  await page.getByRole("button", { name: "Check answers" }).click();
  await expect(page.getByText("3 out of 3 correct")).toBeVisible();
  await page.getByRole("button", { name: "Save result to progress" }).click();
  await page.getByLabel("Practice exercise").selectOption({ label: "River survey briefing" });
  await expect(page.getByText("3 out of 3 correct")).toHaveCount(0);
  await page.goto("/ielts/progress");
  await expect(page.getByText("Repair café announcement")).toBeVisible();
});

test("saves distinct Writing drafts and logs Writing and Speaking reviews without a band", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ielts/writing");
  await page.getByLabel("Your draft").fill("The weekend figures increased.");
  await page.getByRole("button", { name: "Save draft" }).click();
  await page.getByLabel("Practice task").selectOption("task1-energy");
  await expect(page.getByLabel("Your draft")).toHaveValue("");
  await page.getByLabel("Your draft").fill("Electricity use fell in Cedar Hall.");
  await page.getByRole("button", { name: "Save draft" }).click();
  await page.getByLabel("I reviewed my saved response").check();
  await page.getByRole("button", { name: "Log writing review" }).click();
  await expect(page.getByText("Writing review added to progress.")).toBeVisible();
  await page.getByLabel("Practice task").selectOption("task1");
  await expect(page.getByLabel("Your draft")).toHaveValue("The weekend figures increased.");
  await page.goto("/ielts/speaking");
  await page.getByLabel("Speaking part").selectOption("3");
  await page.getByRole("button", { name: "Speak for 2 minutes" }).click();
  await page.getByLabel("I reviewed my response").check();
  await page.getByRole("button", { name: "Log speaking review" }).click();
  await expect(page.getByText("Speaking review added to progress.")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.goto("/ielts/progress");
  await expect(page.getByText("Academic Task 1 · Campus electricity")).toBeVisible();
  await expect(page.getByText("Speaking Part 3, prompt 1")).toBeVisible();
  const sessions = await page.evaluate(() => JSON.parse(localStorage.getItem("gradmeridian-ielts-v1")!).sessions);
  expect(sessions).toHaveLength(2);
  expect(sessions.every((session: { kind: string; band?: number }) => session.kind === "self-assessment" && session.band === undefined)).toBe(true);
});
