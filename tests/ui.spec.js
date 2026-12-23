import { test, expect } from "@playwright/test";
for (const width of [390, 1366])
  test("daily workflow " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.goto("http://127.0.0.1:4173/life-os/");
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await click("Open device-only workspace");
    await click("Add Task");
    await page.getByLabel("Title").fill("Read");
    await page.getByLabel("Repeat").selectOption("Daily");
    await click("Save");
    await click("Complete Read");
    await expect(page.getByText("1 of 1 tasks complete")).toBeVisible();
    await page.reload();
    await click("Open device-only workspace");
    await expect(page.getByText("1 of 1 tasks complete")).toBeVisible();
    await click("Next week");
    await expect(page.getByText("0 of 1 tasks complete")).toBeVisible();
    await click("Add Article");
    await page.getByLabel("Title").fill("راهنما");
    await page.getByLabel("Markdown").fill("## Steps\n\n**Check**");
    await click("Preview");
    await expect(page.getByText("Check", { exact: true })).toBeVisible();
    await click("Save");
    await expect(page.getByText("راهنما")).toBeVisible();
    expect(
      await page.locator("body").evaluate((el) => el.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
