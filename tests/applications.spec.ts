import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("tracks an application, tasks and documents and exports portable files", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const sent: string[] = [];
  page.on("request", (request) => sent.push(request.url() + (request.postData() ?? "")));
  await page.goto("/applications");
  await page.getByLabel("Application name").fill("Sample graduate application");
  await page.getByRole("button", { name: "Add application" }).click();
  await expect(page).toHaveURL(/\/applications#[a-f0-9-]+$/);
  const detailUrl = page.url();
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  await page.getByRole("combobox", { name: "Status", exact: true }).selectOption("Preparing documents");
  await page.getByLabel("Deadline", { exact: true }).fill(today);
  await page.getByRole("textbox", { name: "Notes", exact: true }).fill("Private marker q71x");
  await page.getByRole("button", { name: "Save application" }).click();
  await expect(page.getByText("Preparing documents", { exact: false }).last()).toBeVisible();

  await page.getByLabel("Task name").fill("Request transcript");
  await page.getByLabel("Task due date").fill(today);
  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByRole("checkbox", { name: "Academic transcripts" }).check();
  const workspace = page.getByRole("navigation", { name: "Application workspace" });
  await workspace.getByRole("link", { name: "Documents" }).click();
  await expect(page.getByRole("heading", { name: "Documents", exact: true })).toBeVisible();
  await page.getByRole("checkbox", { name: "Academic transcripts" }).check();
  await page.goto(detailUrl);
  await expect(page.getByText("1 of 1 required items prepared")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Notes", exact: true })).toHaveValue("Private marker q71x");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await workspace.getByRole("link", { name: "Reminders" }).click();
  await expect(page.getByRole("link", { name: /Request transcript/ })).toBeVisible();
  await workspace.getByRole("link", { name: "Calendar" }).click();
  const icsDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export calendar" }).click();
  const ics = await icsDownload;
  expect(ics.suggestedFilename()).toBe("gradmeridian-calendar.ics");
  expect(await readFile(await ics.path(), "utf8")).toContain(`DTSTART;VALUE=DATE:${today.replaceAll("-", "")}`);

  await workspace.getByRole("link", { name: "Applications" }).click();
  const csvDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const csv = await csvDownload;
  expect(await readFile(await csv.path(), "utf8")).toContain("Private marker q71x");
  const localId = new URL(detailUrl).hash.slice(1);
  expect(sent.some((request) => request.includes("q71x") || request.includes("Sample%20graduate") || request.includes(localId))).toBe(false);
});

test("exports, validates and clears application backups", async ({ page }) => {
  await page.goto("/applications");
  await page.getByLabel("Application name").fill("Backup example");
  await page.getByRole("button", { name: "Add application" }).click();
  await page.getByText("Browser data and backup").click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const path = await (await download).path();

  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Clear saved data" }).click();
  await expect(page.getByText("This application is unavailable.")).toBeVisible();
  await page.getByLabel("Import backup").setInputFiles({
    name: "invalid.json", mimeType: "application/json", buffer: Buffer.from('{"version":99}'),
  });
  await expect(page.getByText(/Could not restore this backup/)).toBeVisible();
  await page.getByLabel("Import backup").setInputFiles(path);
  await expect(page.getByLabel("Application name")).toHaveValue("Backup example");
});

test("preserves existing shortlists and clears them through the bookmark backup controls", async ({ page }) => {
  await page.goto("/bookmarks");
  await page.evaluate(() => {
    localStorage.setItem("gradmeridian.scholarship-bookmarks", '["daad-epos"]');
    localStorage.setItem("gradmeridian.universities-bookmarks", '["university-of-bonn"]');
    localStorage.setItem("gradmeridian.programs-bookmarks", '["university-of-bonn-computer-science-msc"]');
  });
  await page.reload();
  await expect(page.getByRole("link", { name: /development-related postgraduate/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "University of Bonn", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Computer Science", exact: true })).toBeVisible();
  await page.getByText("Browser data and backup").click();
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Clear saved data" }).click();
  await expect(page.getByRole("link", { name: "University of Bonn", exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("link", { name: /development-related postgraduate/i })).toHaveCount(0);
});

test("opens the preparation guides and retains a new checklist item", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/family");
  await page.getByRole("link", { name: "Country preparation guides" }).click();
  await expect(page.getByRole("heading", { name: "Country preparation guides" })).toBeVisible();
  await page.getByRole("navigation", { name: "Preparation destinations" }).getByRole("link", { name: "Finland" }).click();
  await expect(page).toHaveURL(/#FI$/);
  for (const [country, code] of [
    ["Canada", "CA"], ["Germany", "DE"], ["Sweden", "SE"], ["Italy", "IT"],
    ["Japan", "JP"], ["South Korea", "KR"], ["Australia", "AU"], ["Netherlands", "NL"], ["France", "FR"],
  ]) {
    await page.getByRole("navigation", { name: "Preparation destinations" }).getByRole("link", { name: country }).click();
    await expect(page).toHaveURL(new RegExp(`#${code}$`));
    const guide = page.locator(`article#${code}`);
    await expect(guide.getByRole("heading", { name: country, exact: true })).toBeVisible();
    await expect(guide.getByRole("heading", { level: 3 })).toHaveCount(4);
  }
  await expect(page.getByRole("link", { name: "Bangladesh document legalisation" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole("link", { name: "document checklist", exact: true }).click();
  await page.getByRole("checkbox", { name: "Marriage certificate and spouse passport" }).check();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Marriage certificate and spouse passport" })).toBeChecked();
});
