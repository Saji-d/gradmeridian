import { expect, test } from "@playwright/test";

test("academic discovery, rank profiles and scholarship links", async ({ page }) => {
  await page.goto("/countries/sweden");
  await page.getByRole("link", { name: "Browse universities" }).click();
  await expect(page.getByLabel("Country")).toHaveValue("SE");
  await page.getByLabel("Ranking provider").selectOption("QS");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await page.getByRole("link", { name: "KTH Royal Institute of Technology" }).click();
  await page.getByText("Rankings and research profiles", { exact: true }).click();
  await expect(page.getByRole("link", { name: "QS · World University Rankings" })).toBeVisible();
  await page.goto("/universities/university-of-oxford");
  await expect(page.getByRole("link", { name: "Clarendon Scholarships" })).toBeVisible();
});

test("programme filtering, comparison and browser bookmarks", async ({ page }) => {
  await page.goto("/disciplines");
  await expect(page.getByText("Cloud Computing", { exact: true })).toBeVisible();
  await page.goto("/programs?country=GB");
  await page.getByRole("checkbox", { name: "Compare Software Engineering", exact: true }).check();
  await page.getByRole("checkbox", { name: "Compare Advanced Computer Science", exact: true }).check();
  await expect(page.getByRole("table")).toBeVisible();
  await page.getByRole("button", { name: "Bookmark Advanced Computer Science", exact: true }).click();
  await page.goto("/bookmarks");
  await expect(page.getByRole("link", { name: "Advanced Computer Science", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Bookmark Advanced Computer Science", exact: true }).click();
  await expect(page.getByRole("link", { name: "Advanced Computer Science", exact: true })).toHaveCount(0);
});

test("university comparison remains usable on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/universities?country=GB");
  await page.getByRole("checkbox", { name: "Compare University of Oxford", exact: true }).check();
  await page.getByRole("checkbox", { name: "Compare University of Cambridge", exact: true }).check();
  await expect(page.getByRole("status")).toHaveText("2 selected.");
  await page.getByRole("link", { name: "View comparison" }).click();
  const comparison = page.getByRole("region", { name: "University comparison" });
  await expect(comparison).toBeInViewport();
  await comparison.focus();
  await expect(comparison).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  if (process.env.PHASE3_SCREENSHOTS) {
    await page.screenshot({ path: "docs/screenshots/phase3-university-comparison-mobile.png" });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto("/programs");
    await expect(page.getByRole("heading", { name: "Programs", exact: true })).toBeVisible();
    await page.screenshot({ path: "docs/screenshots/phase3-programme-explorer-desktop.png" });
  }
});

test("filters verified Leiden profiles and keeps missing coverage explicit", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/universities?country=CA&provider=CWTS%20Leiden%20Ranking");
  await expect(page.getByLabel("Ranking provider")).toHaveValue("CWTS Leiden Ranking");
  await page.getByRole("link", { name: "University of Toronto", exact: true }).click();
  await page.getByText("Rankings and research profiles", { exact: true }).click();
  await expect(page.getByRole("link", { name: "CWTS Leiden Ranking · Open Edition", exact: true }))
    .toHaveAttribute("href", "https://open.leidenranking.com/ranking/2026/university/1083");
  await expect(page.getByRole("link", { name: "ROR record", exact: true }))
    .toHaveAttribute("href", "https://ror.org/03dbr7087");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.goto("/universities/dalarna-university");
  await page.getByText("Rankings and research profiles", { exact: true }).click();
  await expect(page.getByRole("link", { name: "QS · Sustainability 2026" })).toHaveAttribute("href", "https://www.topuniversities.com/universities/dalarna-university");
  await page.goto("/universities/university-of-skovde");
  await page.getByText("Rankings and research profiles", { exact: true }).click();
  await expect(page.getByText("No reviewed ranking profiles are listed.")).toBeVisible();
});

test("shows permitted THE world positions with the publisher credit and full-list link", async ({ page }) => {
  await page.goto("/universities?country=CA&provider=Times%20Higher%20Education");
  await expect(page.getByRole("heading", { name: "3 universities", exact: true })).toBeVisible();
  const toronto = page.getByRole("link", { name: "University of Toronto", exact: true });
  const row = page.getByRole("article").filter({ has: toronto });
  const credit = row.getByText("Times Higher Education World University Rankings 2027", { exact: false });
  await expect(credit).toBeHidden();
  await row.getByText("Sources & Verification", { exact: true }).click();
  await expect(credit).toBeVisible();
  await toronto.click();
  await page.getByText("Rankings and research profiles", { exact: true }).click();
  await expect(page.getByText("#22 worldwide", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Times Higher Education World University Rankings 2027", exact: true }))
    .toHaveAttribute("href", "https://www.timeshighereducation.com/world-university-rankings/latest/world-ranking");
  await page.goto("/universities/university-of-melbourne");
  await page.getByText("Rankings and research profiles", { exact: true }).click();
  await expect(page.getByText("Joint #34 worldwide", { exact: true })).toBeVisible();
  await page.goto("/universities/dalarna-university");
  await page.getByText("Rankings and research profiles", { exact: true }).click();
  await expect(page.getByRole("link", { name: "Times Higher Education World University Rankings 2027", exact: true })).toHaveCount(0);
});
