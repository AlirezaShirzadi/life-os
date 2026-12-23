import { test, expect } from "@playwright/test";
for (const width of [390, 1366])
  test("daily workflow " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await simulateOwner(page);
    await page.goto("http://127.0.0.1:4173/life-os/");
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await click("English");
    await page.getByLabel("Username").fill("fixture");
    await page.getByLabel("Password", { exact: true }).fill("fixture-only");
    await click("Sign in");
    await click("Add Task");
    await page.getByLabel("Title").fill("Read");
    await page.getByLabel("Repeat").selectOption("Daily");
    await click("Save");
    await click("Complete Read");
    await expect(page.getByText("1 of 1 tasks complete")).toBeVisible();
    await page.reload();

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
// Intercept all test traffic. No test credentials or fixture writes reach hosted Auth.
async function simulateOwner(page) {
  const items = [],
    history = [],
    user = {
      id: "11111111-1111-4111-8111-111111111111",
      aud: "authenticated",
      role: "authenticated",
    };
  await page.route("https://**/*", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    const send = (json) => route.fulfill({ json });
    if (req.method() === "OPTIONS")
      return route.fulfill({
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET,POST,PATCH,OPTIONS",
          "access-control-allow-headers":
            req.headers()["access-control-request-headers"] || "*",
        },
      });
    if (url.pathname.endsWith("/token"))
      return send({
        access_token: "fixture",
        refresh_token: "fixture",
        expires_in: 3600,
        token_type: "bearer",
        user,
      });
    if (url.pathname.endsWith("/user")) return send(user);
    if (url.pathname.endsWith("/life_owner"))
      return send([{ user_id: user.id }]);
    const table = url.pathname.endsWith("/life_items") ? items : history;
    if (req.method() === "POST") {
      const record = req.postDataJSON();
      table.push(record);
      return send([{ id: record.id }]);
    }
    return send(table);
  });
}
for (const width of [390, 1366])
  test("Persian calendar and restricted entry " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await simulateOwner(page);
    await page.goto("http://127.0.0.1:4173/life-os/");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator(".shell")).toHaveCount(0);
    await expect(page.getByText("Open device-only workspace")).toHaveCount(0);
    await page.getByLabel("نام کاربری").fill("fixture");
    await page.getByLabel("رمز عبور").fill("fixture-only");
    await page.getByRole("button", { name: "ورود", exact: true }).click();
    await page.getByRole("button", { name: /تقویم/ }).click();
    await expect(page.locator(".dates small").first()).toContainText("شنبه");
    await page.getByRole("button", { name: "ماه بعد" }).click();
    await page
      .getByRole("button", { name: "افزودن کار", exact: true })
      .first()
      .click();
    await page.getByRole("button", { name: /تاریخ شروع/ }).click();
    await expect(page.locator(".picker .dates button").first()).toHaveText("۱");
    await page.locator(".picker .dates button").first().click();
    await expect(page.locator(".picker .dates")).toHaveCount(0);
  });

for (const width of [390, 1366])
  test(
    "quick entry, filtering and keyboard search " + width,
    async ({ page }) => {
      await page.emulateMedia({
        colorScheme: width === 390 ? "dark" : "light",
        reducedMotion: "reduce",
      });
      await page.setViewportSize({ width, height: 820 });
      await simulateOwner(page);
      await page.goto("http://127.0.0.1:4173/life-os/");
      const button = (name) => page.getByRole("button", { name, exact: true });
      await button("English").click();
      await button("Show password").click();
      await expect(page.locator("#pass")).toHaveAttribute("type", "text");
      await button("Hide password").click();
      await page.getByLabel("Username").fill("fixture");
      await page.getByLabel("Password", { exact: true }).fill("fixture-only");
      await button("Sign in").click();
      const quick = page.getByLabel("Quick task", { exact: true });
      await quick.fill("کتاب هفته");
      await quick.press("Enter");
      await button("Complete کتاب هفته").click();
      await expect(page.getByText("1 of 1 tasks complete")).toBeVisible();
      await page.getByRole("button", { name: /Remaining/ }).click();
      await expect(page.getByText("All done")).toBeVisible();
      await page.keyboard.press("Control+k");
      const search = page.getByRole("dialog").getByRole("textbox");
      await search.fill("كتاب");
      await expect(page.locator(".hits button")).toHaveCount(1);
      await search.press("Enter");
      await expect(page.getByLabel("Title")).toHaveValue("کتاب هفته");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      if (width === 390) {
        await page
          .locator(".dock")
          .getByRole("button", { name: "Quick notes" })
          .click();
        await expect(button("New note")).toBeVisible();
      }
      expect(
        await page.locator("body").evaluate((el) => el.scrollWidth),
      ).toBeLessThanOrEqual(width);
    },
  );
