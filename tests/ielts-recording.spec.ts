import { expect, test } from "@playwright/test";

test.use({
  permissions: ["microphone"],
  channel: process.env.CI ? undefined : "chrome",
  launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
});

test("records and plays back locally after navigating from the academy", async ({ page }) => {
  await page.goto("/ielts");
  await page.getByRole("navigation", { name: "IELTS navigation" }).getByRole("link", { name: "Speaking" }).click();
  await page.getByRole("button", { name: "Record response" }).click();
  await expect(page.getByText("Microphone recording is active.")).toBeVisible();
  await expect(page.getByRole("timer")).toContainText("119 seconds");
  await page.getByRole("button", { name: "Stop recording" }).click();
  const audio = page.locator("audio");
  await expect(audio).toHaveAttribute("src", /^data:audio\//);
  await expect.poll(() => audio.evaluate((element: HTMLAudioElement) => element.readyState)).toBeGreaterThan(0);
  await page.reload();
  await expect(audio).toHaveAttribute("src", /^data:audio\//);
  await page.getByRole("button", { name: "Remove recording" }).click();
  await expect(audio).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(audio).toHaveAttribute("src", /^data:audio\//);
});
