import { expect, test } from "@playwright/test";

/** Where a dialog puts the keyboard, and what a phone or the dark theme must not hide. */



for (const [what, route, trigger, dialog] of [
  ["Notifications", "/app", /^Notifications/, "Notifications"],
  ["Publish", "/app/forms/f1", /^Live$/, /published/i],
  ["Delete account", "/app/settings", "Delete account", "Delete your account?"],
] as const) {
  test(`${what}: focus moves into the dialog, stays there, and comes back`, async ({ page }) => {
    await page.goto(route);
    const button = page.getByRole("button", { name: trigger, exact: typeof trigger === "string" }).first();
    await expect(page.getByRole("button", { name: "Search", exact: true })).toBeVisible({ timeout: 45_000 });
    await button.click();
    const box = page.getByRole("dialog", { name: dialog });
    await expect(box).toBeVisible();
    const holdsFocus = () => box.evaluate((el) => el.contains(document.activeElement));
    await expect.poll(holdsFocus).toBe(true);
    for (let i = 0; i < 25; i++) await page.keyboard.press("Tab");
    expect(await holdsFocus()).toBe(true);
    await page.keyboard.press("Escape");
    await expect(box).toBeHidden();
    await expect(button).toBeFocused();
  });
}

test("the account menu opens on its first item, moves with the arrows, and gives focus back", async ({ page }) => {
  await page.goto("/app");
  const pill = page.getByRole("button", { name: "Maya Ortiz" });
  await expect(pill).toBeVisible({ timeout: 45_000 });
  await pill.click();
  const menu = page.getByRole("menu", { name: "Account" });
  await expect(menu.getByRole("menuitem", { name: "Account", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(menu.getByRole("menuitem", { name: "Company settings" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(pill).toBeFocused();
});

test("header menus are readable in the dark theme", async ({ page }) => {
  await page.goto("/app?lf_theme=dark");
  await expect(page.locator("html")).toHaveAttribute("data-app-theme", "dark", { timeout: 45_000 });
  await page.getByRole("button", { name: "Maya Ortiz" }).click();
  const light = (css: string) => {
    const [r, g, b] = css.match(/[\d.]+/g)!.map(Number);
    return (0.299 * r! + 0.587 * g! + 0.114 * b!) / 255;
  };
  const menu = page.getByRole("menu", { name: "Account" });
  const [ink, card] = await menu.evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor]);
  expect(Math.abs(light(ink!) - light(card!))).toBeGreaterThan(0.5);
});

test("selecting a question does not make the builder scroll sideways", async ({ page }) => {
  await page.goto("/app/forms/f1");
  await expect(page.getByRole("button", { name: /^Undo: / })).toBeVisible({ timeout: 45_000 });
  await page.locator("[data-block-id]").first().click();
  await expect(page.getByText("Field settings")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a member's name is not squeezed out by their role and buttons", async ({ page }) => {
    await page.goto("/app/settings?tab=team");
    const name = page.locator(".lf-row-title", { hasText: "Ravi Menon" });
    await expect(name).toBeVisible({ timeout: 45_000 });
    expect(await name.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });

  test("the company list stays on the screen", async ({ page }) => {
    await page.goto("/app");
    await page.getByRole("button", { name: /Switch company/ }).click();
    const box = (await page.getByRole("menu", { name: "Your companies" }).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  });

  test("the Livoform credit does not cover the form's own name", async ({ page }) => {
    await page.goto("/studio-nine/client-onboarding");
    const credit = (await page.locator(".lf-live-credit").boundingBox())!;
    const brand = (await page.locator(".lf-live-brand").boundingBox())!;
    expect(brand.y).toBeGreaterThanOrEqual(credit.y + credit.height);
  });
});
