import { expect, test } from "@playwright/test";
import { expectAccessible } from "./helpers";

test("the home page is accessible", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("main")).toBeVisible();
  // The hero's words sit on the animated sky, which axe cannot see (it reads
  // the page's own pale background), so they are checked by eye instead.
  await expectAccessible(page, { exclude: ".lf-hero-eyebrow, .lf-hero-sub" });
});

test("the client onboarding kit links every stage to its template, and is accessible", async ({ page }) => {
  await page.goto("/resources/client-onboarding-kit");
  await expect(page.getByRole("heading", { level: 1, name: "The client onboarding kit" })).toBeVisible();
  for (const slug of ["lead-qualification", "website-questionnaire", "client-onboarding", "branding-questionnaire", "creative-brief", "project-handover"]) {
    await expect(page.locator(`a[href="/signup?template=${slug}"]`).first()).toBeAttached();
  }
  // The hero sits on the sky, which axe cannot see; checked by eye instead.
  await expectAccessible(page, { include: "main" });
});

test("an agency template shows advice on its answers and points to the kit", async ({ page }) => {
  await page.goto("/templates/website-questionnaire");
  await expect(page.getByRole("heading", { name: "From answers to scope and a quote" })).toBeVisible();
  await expect(page.locator('a[href="/resources/client-onboarding-kit#discovery"]')).toBeAttached();
});

test("the inbox filters by the company's own statuses, and they can be changed", async ({ page }) => {
  await page.goto("/app/responses");
  await expect(page.getByRole("heading", { name: "Responses" })).toBeVisible();
  const status = page.getByRole("combobox", { name: "Status" }).or(page.getByRole("button", { name: "Status" })).first();
  await status.click();
  await expect(page.getByRole("option", { name: "Waiting on them" })).toBeVisible();
  await page.getByRole("option", { name: "Change statuses…" }).click();
  await expect(page.getByRole("dialog", { name: "Response statuses" })).toBeVisible();
  await expectAccessible(page, { include: "[role=dialog]" });
});

test("the builder lists its keyboard shortcuts on ?", async ({ page }) => {
  await page.goto("/app/forms/f1");
  await expect(page.locator("[data-block-id]").first()).toBeVisible({ timeout: 45_000 });
  // The questions are server-rendered; Undo appears once the page is live.
  await expect(page.getByRole("button", { name: /^Undo: / })).toBeVisible({ timeout: 45_000 });
  await page.locator("body").press("Shift+Slash");
  await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
});

test("Settings → Developers shows the AI assistant address and connected apps", async ({ page }) => {
  await page.goto("/app/settings?tab=developers");
  await expect(page.getByText(/api\/mcp/).first()).toBeVisible();
  await expect(page.getByText("Claude", { exact: true })).toBeVisible();
  await expectAccessible(page, { include: "main" });
});

test("Settings → Notifications offers push for each device, and lists them", async ({ page }) => {
  await page.goto("/app/settings?tab=notifications");
  await expect(page.getByRole("heading", { name: "Push notifications" })).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole("switch", { name: "Push notifications on this device" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Signed-up devices" }).getByText("Safari on iOS")).toBeVisible();
  await expectAccessible(page, { include: "main" });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the builder leads with the questions, and a question's settings open as a sheet", async ({ page }) => {
    await page.goto("/app/forms/f1");
    const first = page.locator("[data-block-id]").first();
    await expect(first).toBeVisible({ timeout: 45_000 });
    await expect(page.getByRole("button", { name: /^Undo: / })).toBeVisible({ timeout: 45_000 });
    // The field library and the empty settings panel are desktop furniture.
    await expect(page.getByPlaceholder("Search fields")).toBeHidden();
    await expect(page.getByText("Nothing selected")).toBeHidden();

    await first.click();
    await first.getByRole("button", { name: "Settings for this question" }).click();
    const sheet = page.getByRole("dialog", { name: "Question settings" });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("button", { name: "Done" }).click();
    await expect(sheet).toBeHidden();

    // Adding a question opens the list without the keyboard over it.
    await page.getByRole("button", { name: "Add question" }).click();
    const picker = page.getByRole("dialog", { name: "Add a question" });
    await expect(picker).toBeVisible();
    await expect(picker.getByLabel("Search field types")).not.toBeFocused();
  });

  test("the header's controls do not overlap, from a large phone to a small one", async ({ page }) => {
    await page.goto("/app");
    await expect(page.getByRole("button", { name: "Search" })).toBeVisible({ timeout: 45_000 });
    for (const width of [430, 390, 375]) {
      await page.setViewportSize({ width, height: 844 });
      const boxes = await page.locator(".lf-app-bar-left > *, .lf-app-bar-right > *").evaluateAll((els) =>
        els
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width > 0)
          .map((r) => [r.left, r.right]),
      );
      boxes.sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < boxes.length; i++) expect(boxes[i][0], `at ${width}px`).toBeGreaterThanOrEqual(boxes[i - 1][1] - 0.5);
    }
  });
});
