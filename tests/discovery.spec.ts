import { expect, test } from "@playwright/test";

test("shows key facts on each scholarship and filters from chips and the deadline strip", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/scholarships");
  const first = page.getByRole("article").first();
  await expect(first.getByRole("heading")).toBeInViewport();
  for (const label of ["Funding", "Tuition covered", "Bangladeshi applicants", "University application fee",
    "Scholarship application fee"]) {
    await expect(first.getByText(label, { exact: true })).toBeVisible();
  }
  const evidence = first.locator(".award-evidence");
  await expect(evidence.getByText("Sources checked", { exact: true })).toBeHidden();
  await evidence.locator("summary").click();
  await expect(evidence.getByText("Sources checked", { exact: true })).toBeVisible();
  await evidence.locator("summary").click();

  // Unknown costs are never shown as free.
  await expect(first.getByText(/\bfree\b/i)).toHaveCount(0);

  const sidebar = page.getByRole("complementary", { name: "Filters" });
  const quick = sidebar.locator("details.filter-group").filter({ has: page.locator("summary").filter({ hasText: /^Funding/ }) });
  const funding = quick.locator("summary");
  await expect(quick).not.toHaveAttribute("open");
  expect((await sidebar.boundingBox())!.y + (await sidebar.boundingBox())!.height).toBeLessThan(900);
  await funding.focus();
  await page.keyboard.press("Enter");
  await expect(quick).toHaveAttribute("open", "");
  await quick.getByRole("link", { name: "Fully funded" }).click();
  await expect(page).toHaveURL(/funding=full/);
  await expect(quick.getByRole("link", { name: "Fully funded" })).toHaveAttribute("aria-current", "true");
  await page.getByRole("link", { name: /Remove filter Funding/ }).click();
  await expect(page).not.toHaveURL(/funding=/);

  // The snapshot's dates are fixed, so a later run may have no upcoming month left to press.
  await page.goto("/scholarships?month=2000-01");
  await expect(page.getByRole("heading", { name: "0 scholarships" })).toBeVisible();
  await page.goto("/scholarships");
  await sidebar.getByText("Deadlines", { exact: true }).click();
  const timeline = page.locator(".runway");
  await timeline.getByText("Deadlines in the next 12 months", { exact: true }).click();
  await expect(timeline).toHaveAttribute("open", "");
  const months = timeline.getByRole("link");
  if (!await months.count()) return;
  const month = months.first();
  const count = Number((await month.getAttribute("aria-label"))!.match(/: (\d+)/)![1]);
  await month.click();
  await expect(page).toHaveURL(/month=\d{4}-\d{2}/);
  await expect(page.getByRole("heading", { name: new RegExp(`^${count} scholarships?$`) })).toBeVisible();
});

test("jumps to a record from the keyboard and never overflows a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/scholarships");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const input = page.getByRole("combobox", { name: "Jump to" });
  // The shortcut exists only once the header has hydrated.
  await expect(async () => {
    await page.keyboard.press("Control+k");
    await expect(input).toBeFocused({ timeout: 500 });
  }).toPass();
  await input.fill("no-such-record");
  await expect(input).toHaveAttribute("aria-expanded", "false");
  await input.fill("daad");
  await expect(page.getByRole("option").first()).toContainText("Development-Related");
  await input.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  // Closing a palette opened from its button returns focus to that button.
  const trigger = page.getByRole("button", { name: "Jump to a page or record" });
  await trigger.click();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Control+k");
  await input.fill("development related");
  await expect(page.getByRole("option").first()).toContainText("Development-Related");
  await input.press("Enter");
  await expect(page).toHaveURL(/\/scholarships\/daad/);
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("tab", { name: "Spouse & visa" }).click();
  await expect(page.getByRole("heading", { name: "Spouse, visa and costs" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("shows sourced funding terms and keeps unknown fees explicit on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/scholarships/daad-epos");
  await expect(page.getByText("EUR 992-1,400 per month (varies by award type)").first()).toBeVisible();
  await expect(page.getByText("Not verified", { exact: true }).first()).toBeVisible();
  const source = page.locator(".funding-summary").getByRole("link", { name: "Official source for this funding detail" }).nth(1);
  await expect(source).toHaveAttribute("href", "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50076777");
  const evidence = page.locator(".funding-disclosure");
  await evidence.getByText("Funding and application fee evidence").click();
  await expect(evidence.getByText("University or programme application", { exact: true })).toBeVisible();
  await expect(page.getByText(/Refundability not verified/).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("shows sourced variable tuition coverage without overflow on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/scholarships/helsinki-scholarship-programme-2027");
  await expect(page.getByText("Varies by award").first()).toBeVisible();
  const evidence = page.locator(".funding-disclosure");
  await evidence.getByText("Funding and application fee evidence").click();
  await expect(evidence.getByText(/50% or 100% tuition waivers/)).toBeVisible();
  await expect(evidence.getByText(/does not cover living expenses/).first()).toBeVisible();
  await expect(page.getByText("EUR 100 · Non-refundable").first()).toBeVisible();
  await expect(evidence.getByText("Waiver eligibility")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await page.goto("/scholarships/gates-cambridge-international");
  await expect(page.getByText("GBP (varies by course)").first()).toBeVisible();
  const cambridgeEvidence = page.locator(".funding-disclosure");
  await cambridgeEvidence.getByText("Funding and application fee evidence").click();
  await expect(cambridgeEvidence).toContainText("GBP 85");
  await expect(cambridgeEvidence).toContainText("GBP 20");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await page.goto("/scholarships/kaust-fellowship");
  await expect(page.getByText("USD 20,000-30,000 per year (varies by award type)").first()).toBeVisible();
  const kaustEvidence = page.locator(".funding-disclosure");
  await kaustEvidence.getByText("Funding and application fee evidence").click();
  await expect(kaustEvidence).toContainText("Ph.D. students");
  await expect(kaustEvidence).toContainText("USD 25,000-30,000 per year");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await page.goto("/scholarships/commonwealth-masters");
  await expect(page.getByText("GBP 1,712-2,000 per month (varies by award type)").first()).toBeVisible();
  const commonwealthEvidence = page.locator(".funding-disclosure");
  await commonwealthEvidence.getByText("Funding and application fee evidence").click();
  await expect(commonwealthEvidence).toContainText("GBP 622 per month");
  await expect(commonwealthEvidence).toContainText("GBP 154 per month");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("shortlists master’s awards using sourced spouse, funding and couple-cost evidence", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/scholarships");
  const filter = page.getByRole("button", { name: "Filter", exact: true });
  await expect(page.getByRole("article").first().getByRole("heading")).toBeInViewport();
  await filter.press("Enter");
  await expect(page.getByRole("button", { name: "Close filters" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Close filters" })).toBeHidden();
  await filter.click();
  await page.getByText("Spouse", { exact: true }).click();
  await page.getByRole("link", { name: "Spouse-friendly and fully funded shortlist" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Spouse-friendly and fully funded shortlist");
  const sweden = page.getByRole("article").filter({ hasText: "Swedish Institute Scholarship for Global Professionals" });
  await expect(sweden.getByRole("link", { name: "Full tuition", exact: true })).toBeVisible();
  await expect(sweden.getByRole("link", { name: "Spouse can apply", exact: true })).toBeVisible();
  await expect(sweden.getByText("Food for two.", { exact: true })).toBeVisible();
  await expect(sweden).toContainText("SEK 5,460");
  await expect(sweden).toContainText("Monthly costs still unknown");
  await expect(sweden).toContainText("No additional grants for family members");
  await expect(page.getByRole("article").filter({ hasText: "DAAD" })).toHaveCount(0);
  await expect(page.getByRole("article").filter({ hasText: "Aalto" })).toHaveCount(0);
  await expect(page.getByRole("article").filter({ hasText: "Chevening" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("homepage chart counts match their filtered scholarship lists", async ({ page }) => {
  await page.goto("/");
  const catalogue = page.getByRole("region", { name: "Scholarship catalogue" });
  for (const facet of ["month", "funding", "country"]) {
    const links = catalogue.locator(`a[href^="/scholarships?${facet}="]`);
    // The reviewed catalogue's dates eventually pass.
    if (facet === "month" && await links.count() === 0) continue;
    const link = facet === "funding" ? catalogue.getByRole("link", { name: /Funding not recorded/ }) : links.first();
    const count = Number.parseInt(await link.locator("strong").innerText(), 10);
    await link.click();
    await expect(page.getByRole("heading", { name: `${count} ${count === 1 ? "scholarship" : "scholarships"}` })).toBeVisible();
    await page.goBack();
  }
});
