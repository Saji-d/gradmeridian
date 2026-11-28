import { expect, test, type Page } from "@playwright/test";
import programmes from "../data/seeds/programs.json";
import universities from "../data/seeds/universities.json";

const phone = { width: 390, height: 844 };
const day = (offset: number) => new Date(Date.now() + 6 * 3_600_000 + offset * 86_400_000).toISOString().slice(0, 10);
const height = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight);

test("starts an empty browser with useful actions and no zeros, then shows saved progress", async ({ page }) => {
  const response = await page.goto("/");
  // Nothing personal is rendered on the server.
  expect(await response!.text()).not.toMatch(/Your application deadlines|Nothing is saved/);
  const yours = page.getByRole("region", { name: "Your saved work" });
  await expect(page.getByRole("region", { name: "Recently verified opportunities" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Track an application" })).toBeVisible();
  await expect(yours).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Next scholarship deadlines" })).toBeVisible();

  await page.evaluate(([deadline, start]) => {
    localStorage.setItem("gradmeridian-applications-v1", JSON.stringify({ version: 1, reminderDays: 7, documents: [], applications: [{
      id: "00000000-0000-4000-8000-000000000001", name: "Fictional application", organization: "", status: "Preparing documents",
      deadline, interview: "", notes: "", interviewNotes: "", tasks: [], required: ["Academic transcripts"],
      history: [{ at: "2026-01-01T00:00:00.000Z", status: "Preparing documents" }],
    }] }));
    localStorage.setItem("gradmeridian-ielts-v1", JSON.stringify({ version: 1, completed: [], sessions: [], drafts: { task1: "", task2: "" },
      plan: { start, exam: "", weeks: 2, minutes: 30, days: 7, weakest: "writing", target: 7 } }));
    localStorage.setItem("gradmeridian-bookmarks-v1", JSON.stringify({ version: 1, scholarships: ["daad-epos"], universities: [], programs: [] }));
  }, [day(10), day(0)]);
  await page.reload();
  await expect(yours.getByRole("link", { name: /Fictional application.*10 days left/ })).toBeVisible();
  await expect(yours.getByRole("list", { name: "Applications by status" })).toContainText("1 preparing documents");
  await expect(yours.getByText("Academic transcripts", { exact: true })).toBeVisible();
  await expect(yours.getByRole("link", { name: /Skill practice: writing.*Today, 30 minutes/ })).toBeVisible();
  await expect(yours.getByRole("link", { name: /Development-Related/ })).toBeVisible();
});

test("counts universities and programmes, removes filters from chips and shows unknowns plainly", async ({ page }) => {
  await page.goto("/universities?country=GB");
  await expect(page.getByRole("heading", { name: /^\d+ universities$/ })).toBeVisible();
  const first = page.getByRole("article").first();
  for (const label of ["Linked programmes", "Linked scholarships", "Disciplines"]) await expect(first.getByText(label, { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /Remove filter Country/ }).click();
  await expect(page).toHaveURL(/\/universities$/);
  await expect(page.getByRole("heading", { name: `${universities.items.length} universities` })).toBeVisible();

  await page.goto("/programs");
  await expect(page.getByRole("article")).toHaveCount(6);
  await page.getByRole("button", { name: `Show all ${programmes.items.length} programmes` }).click();
  await expect(page.getByRole("article")).toHaveCount(programmes.items.length);
  await expect(page.getByRole("article").filter({ hasText: "Not verified" }).first()).toBeVisible();
  await expect(page.getByRole("article").getByText(/^(0|Free)$/)).toHaveCount(0);

  const names = page.getByRole("checkbox", { name: /^Compare / });
  await names.nth(0).check();
  await names.nth(1).check();
  const selected = page.getByRole("list", { name: "Selected for comparison" });
  await selected.getByRole("button").first().click();
  await expect(page.getByRole("status")).toHaveText("1 selected.");
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("searches and filters resources and mock tests with counts and an empty state", async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto("/ielts/resources");
  await expect(page.getByRole("heading", { name: "46 resources" })).toBeVisible();
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await page.getByRole("combobox", { name: "Skill", exact: true }).selectOption("writing");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByRole("heading", { name: "7 resources" })).toBeVisible();
  await page.getByRole("link", { name: /Remove filter Skill/ }).click();
  await expect(page.getByRole("heading", { name: "46 resources" })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search" }).fill("no-such-resource");
  await page.getByRole("button", { name: "Submit search" }).click();
  await expect(page.getByText("Nothing matches this search and these filters.")).toBeVisible();
  await page.getByRole("link", { name: "Show all resources" }).click();
  await expect(page.getByRole("heading", { name: "46 resources" })).toBeVisible();

  await page.goto("/ielts/mock-tests?access=free_registration");
  await expect(page.getByRole("heading", { name: "3 mock tests" })).toBeVisible();
  await expect(page.getByLabel("Access cost")).toHaveValue("free_registration");
});

test("keeps long pages short on a phone", async ({ page }) => {
  await page.setViewportSize(phone);
  // Before this work: 17700, 10663, 6694 and 5134 pixels.
  for (const [path, limit] of [["/my-matches", 3800], ["/ielts/resources", 3200], ["/programs", 4500], ["/profile", 2200]] as const) {
    await page.evaluate(() => localStorage.setItem("gradmeridian-profile",
      JSON.stringify({ version: 2, profile: { nationality: "BD" } }))).catch(() => {});
    await page.goto(path);
    await expect(page.getByRole("main").getByText(/^Loading/)).toHaveCount(0);
    await expect.poll(() => height(page), { message: path }).toBeLessThan(limit);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(390);
  }
});

test("saves profile fields from open and closed sections", async ({ page }) => {
  await page.goto("/profile");
  await page.getByRole("heading", { name: "Work and skills" }).click();
  await page.getByLabel("Technical skills").fill("Fictional skill");
  await page.getByRole("heading", { name: "Work and skills" }).click();
  await page.getByLabel("University", { exact: true }).fill("Fictional University");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("gradmeridian-profile")!).profile);
  expect(await read()).toMatchObject({ university: "Fictional University", technicalSkills: ["Fictional skill"], nationality: "BD" });
  // A second save with the section never opened keeps its value.
  await page.reload();
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  expect(await read()).toMatchObject({ technicalSkills: ["Fictional skill"] });
  // An invalid value in a closed section opens it and takes focus.
  await page.getByRole("heading", { name: "Study goals" }).click();
  await page.getByLabel("Comparison currency").fill("Taka");
  await page.getByRole("heading", { name: "Study goals" }).click();
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByLabel("Comparison currency")).toBeFocused();
});

test("restores a removed task and practice session", async ({ page }) => {
  await page.goto("/applications");
  await page.getByLabel("Application name").fill("Undo example");
  await page.getByRole("button", { name: "Add application" }).click();
  for (const title of ["First task", "Second task"]) {
    await page.getByLabel("Task name").fill(title);
    await page.getByRole("button", { name: "Add task" }).click();
  }
  const tasks = () => page.evaluate(() => JSON.parse(localStorage.getItem("gradmeridian-applications-v1")!)
    .applications[0].tasks.map(({ title }: { title: string }) => title));
  await page.getByRole("button", { name: "Remove task First task" }).click();
  expect(await tasks()).toEqual(["Second task"]);
  await expect(page.getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Enter");
  expect(await tasks()).toEqual(["First task", "Second task"]);

  await page.goto("/ielts/progress");
  await page.getByLabel("Minutes").fill("25");
  await page.getByRole("button", { name: "Save session" }).click();
  await page.getByRole("button", { name: /^Remove session/ }).click();
  await expect(page.getByText("Log your first practice session", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: /^Remove session/ })).toHaveCount(1);
});

test("gives standalone links a finger-sized target on a phone", async ({ page }) => {
  await page.setViewportSize(phone);
  for (const path of ["/", "/scholarships/daad-epos", "/countries/germany", "/universities/university-of-bonn", "/programs",
    "/disciplines", "/ielts", "/ielts/mock-tests", "/applications", "/my-matches", "/settings", "/bookmarks"]) {
    await page.goto(path);
    await expect(page.getByRole("main").getByText(/^Loading/)).toHaveCount(0);
    const small = await page.locator("main a").evaluateAll((links) => links.flatMap((link) => {
      const box = link.getBoundingClientRect();
      // Links inside a sentence follow the line height. A row title link is stretched over its whole row.
      const alone = link.parentElement!.textContent!.trim() === link.textContent!.trim();
      if (!alone || !box.height || link.closest(".row-title, .record-aside nav")) return [];
      return box.height < 43.5 ? [`${link.textContent} ${Math.round(box.height)}`] : [];
    }));
    expect(small, path).toEqual([]);
  }
});

test("forgets a pending undo once study data is cleared", async ({ page }) => {
  await page.goto("/ielts/progress");
  await page.getByRole("textbox", { name: "Date" }).or(page.getByLabel("Date", { exact: true })).first().fill("2026-11-01");
  await page.getByLabel("Minutes", { exact: true }).fill("20");
  await page.getByRole("button", { name: "Save session" }).click();
  await page.getByRole("button", { name: /^Remove session/ }).click();
  await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
  await page.getByText("Browser data and backup").click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Clear saved data" }).click();
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
});
