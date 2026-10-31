import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./helpers";

/**
 * Livoform's own right-click menu: a surface's actions where it has them, a
 * small menu everywhere else, and the browser's own in typing boxes and on
 * Shift + right-click.
 */

const menu = (page: Page) => page.locator(".lf-cmenu");

/** Whether something cancelled the browser's menu for a right-click on `el` (dispatched, so Shift can be held). */
async function prevented(el: Locator, shift = false) {
  return el.evaluate((node, shiftKey) => {
    const r = node.getBoundingClientRect();
    const e = new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      button: 2,
      shiftKey,
      clientX: r.left + 5,
      clientY: r.top + 5,
    });
    node.dispatchEvent(e);
    return e.defaultPrevented;
  }, shift);
}

test("a form row's menu has its actions, and works from the keyboard", async ({ page }) => {
  await page.goto("/app/forms");
  const row = page.locator(".lf-formrow").filter({ hasText: "Client Onboarding" });
  await expect(row).toBeVisible({ timeout: 45_000 });

  await row.locator(".lf-formrow-figures").click({ button: "right" });
  const m = page.getByRole("menu", { name: "Actions for Client Onboarding" });
  await expect(m).toBeVisible();
  for (const name of ["Edit", "Open in new tab", "Preview", "Share", "Duplicate", "Move to Deleted"]) {
    await expect(m.getByRole("menuitem", { name })).toBeVisible();
  }
  // Checked once it has faded in: halfway, its text is too faint to pass.
  await m.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  await expectAccessible(page, { include: ".lf-cmenu" });

  // The arrow keys move through the items; Escape closes it.
  await page.keyboard.press("ArrowDown");
  await expect(m.getByRole("menuitem", { name: "Edit" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(m.getByRole("menuitem", { name: "Open in new tab" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(m.getByRole("menuitem", { name: "Move to Deleted" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu(page)).toHaveCount(0);

  // Shift+F10 opens it for whatever has focus, with the first item ready.
  await row.locator(".lf-formrow-main").focus();
  await page.keyboard.press("Shift+F10");
  await expect(m.getByRole("menuitem", { name: "Edit" })).toBeFocused();

  // An item runs its action and closes the menu.
  await m.getByRole("menuitem", { name: "Share" }).click();
  await expect(menu(page)).toHaveCount(0);
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("typing boxes and Shift + right-click keep the browser's menu", async ({ page }) => {
  await page.goto("/app/forms");
  await expect(page.locator(".lf-formrow").first()).toBeVisible({ timeout: 45_000 });
  const search = page.getByRole("textbox").first();
  expect(await prevented(search)).toBe(false);
  expect(await prevented(page.locator(".lf-formrow").first(), true)).toBe(false);
  await expect(menu(page)).toHaveCount(0);
  // An ordinary right-click is ours.
  expect(await prevented(page.locator(".lf-formrow").first())).toBe(true);
  await expect(menu(page)).toBeVisible();
});

test("a link, and the page around it, get a small menu of their own", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/pricing");
  const link = page.locator("main a[href^='/']").first();
  await link.click({ button: "right" });
  const m = page.getByRole("menu", { name: "Link" });
  await expect(m.getByRole("menuitem", { name: "Open in new tab" })).toBeVisible();
  await m.getByRole("menuitem", { name: "Copy link" }).click();
  await expect(page.getByText("Link copied")).toBeVisible();
  const href = await link.evaluate((a) => (a as HTMLAnchorElement).href);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(href);

  await page.locator("main p:visible").first().click({ button: "right" });
  const pageMenu = page.getByRole("menu", { name: "Page" });
  await expect(pageMenu.getByRole("menuitem", { name: "Reload" })).toBeVisible();
  await expect(pageMenu.getByRole("menuitem", { name: "Copy page link" })).toBeVisible();
  // A click anywhere else closes it.
  await page.mouse.click(5, 300);
  await expect(menu(page)).toHaveCount(0);
});

test("a question in the builder can be duplicated, required or deleted from its menu", async ({ page }) => {
  await page.goto("/app/forms/f1");
  const q = page.locator("article.lf-qcard").first();
  await expect(q).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole("button", { name: /^Undo: / })).toBeVisible({ timeout: 45_000 });
  // On its type line: its title is a typing box, which keeps the browser's menu.
  await q.locator(".lf-qcard-type").click({ button: "right" });
  const m = page.getByRole("menu", { name: "Question actions" });
  for (const name of ["Settings", "Duplicate", "Add a question below", "Move down", "Comment", "Delete"]) {
    await expect(m.getByRole("menuitem", { name })).toBeVisible();
  }
  await expect(m.getByRole("menuitem", { name: /^Make (required|optional)$/ })).toBeVisible();
  // The first question cannot move up.
  await expect(m.getByRole("menuitem", { name: "Move up" })).toHaveAttribute("aria-disabled", "true");
});

test("a response row's menu opens it and offers its actions", async ({ page }) => {
  await page.goto("/app/responses");
  await expect(page.getByRole("heading", { name: "Responses" })).toBeVisible({ timeout: 45_000 });
  const row = page.locator("tbody tr").first();
  await row.click({ button: "right" });
  const m = page.getByRole("menu", { name: "Response actions" });
  await expect(m.getByRole("menuitem", { name: "Open" })).toBeVisible();
  await expect(m.getByRole("menuitem", { name: "Export as CSV" })).toBeVisible();
  await expect(m.getByRole("menuitem", { name: "Copy link to response" })).toBeVisible();
  await m.getByRole("menuitem", { name: "Open" }).click();
  await expect(page.getByRole("dialog").first()).toBeVisible();
});

test("a published form's menu wears the form's own look and has no app actions", async ({ page }) => {
  await page.goto("/studio-nine/client-onboarding");
  const heading = page.locator(".lf-live h1, .lf-live h2").first();
  await expect(heading).toBeVisible({ timeout: 45_000 });
  await heading.click({ button: "right" });
  await expect(menu(page)).toHaveAttribute("data-skin", "true");
  await expect(menu(page).getByRole("menuitem")).toHaveText(["Back", "Forward", "Reload", "Copy page link"]);
  // Its answer boxes keep the browser's menu, for spellcheck and paste.
  await page.keyboard.press("Escape");
  const box = page.locator(".lf-live input[type=text], .lf-live input:not([type]), .lf-live textarea").first();
  if (await box.count()) expect(await prevented(box)).toBe(false);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  /** A long press with a real finger: touch events through the browser's own input pipeline. */
  async function longPress(page: Page, el: Locator) {
    const box = (await el.boundingBox())!;
    const x = box.x + Math.min(box.width / 2, 60);
    const y = box.y + box.height / 2;
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await page.waitForTimeout(700);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }

  test("a long press opens the menu as a bottom sheet, and the tap does not open the form", async ({ page }) => {
    await page.goto("/app/forms");
    const row = page.locator(".lf-formrow").filter({ hasText: "Client Onboarding" });
    await expect(row).toBeVisible({ timeout: 45_000 });
    await longPress(page, row);
    const sheet = page.locator('.lf-cmenu[data-sheet="true"]');
    await expect(sheet).toBeVisible();
    await expect(sheet.getByText("Client Onboarding")).toBeVisible();
    // It sits on the bottom edge, the full width of the screen.
    const box = (await sheet.boundingBox())!;
    expect(Math.round(box.x)).toBe(0);
    expect(Math.round(box.width)).toBe(390);
    expect(Math.round(box.y + box.height)).toBe(844);
    // Lifting the finger chose nothing: no dialog, no new page.
    await expect(page).toHaveURL(/\/app\/forms$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    // A tap on the dimmed page closes it.
    await page.locator(".lf-cmenu-scrim").tap({ position: { x: 20, y: 40 } });
    await expect(sheet).toHaveCount(0);
  });
});
