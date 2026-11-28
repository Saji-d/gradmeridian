import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test("checks a temporary profile at 390px without persisting or sending answers", async ({ page, request }) => {
  const url = "/scholarships?q=uppsala";
  const response = await request.get(url);
  expect(await response.text()).not.toContain("Personal eligibility ·");
  await page.goto(url);
  const status = page.getByText(/^Personal eligibility ·/);
  await expect(status).toHaveCount(0);
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await page.getByText("Temporary eligibility check", { exact: true }).click();
  await page.getByLabel("Nationality").fill("SE");
  const submitted: string[] = [];
  page.on("request", (req) => {
    if (req.method() !== "GET") submitted.push(req.url());
  });
  await page.getByRole("button", { name: "Check eligibility", exact: true }).click();
  await expect(status).toHaveText("Personal eligibility · Mandatory requirement unmet");
  await status.click();
  await expect(page.getByRole("link", { name: /Official source.*2026-11-27/ }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(await page.evaluate(() => localStorage.getItem("gradmeridian-profile"))).toBeNull();
  expect(submitted).toEqual([]);
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await page.getByRole("button", { name: "Clear temporary check" }).click();
  await expect(status).toHaveCount(0);
  await expect(page.getByLabel("Nationality")).toHaveValue("");
});

test("automatically checks a saved browser profile with no personal result in the guest response", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("gradmeridian-profile", JSON.stringify({
      version: 2,
      profile: { nationality: "SE", university: "FictionalEligibilitySentinelUniversity" },
    }));
  });
  const response = await page.goto("/scholarships?q=uppsala");
  expect(await response!.text()).not.toMatch(/FictionalEligibilitySentinelUniversity|Personal eligibility ·/);
  await expect(page.getByText("Personal eligibility · Mandatory requirement unmet")).toBeVisible();
  await expect(page.getByText("Temporary eligibility check")).toHaveCount(0);
});

test("keeps the programme shortlist owner-only", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("gradmeridian-profile", JSON.stringify({
      version: 2, profile: { nationality: "BD", academicDiscipline: "Computing" },
    }));
  });
  await page.goto("/my-matches");
  await expect(page.getByRole("heading", { name: "My Matches" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "2028 programme shortlist" })).toHaveCount(0);
  await expect(page.getByRole("article").first()).toBeVisible();
});
