import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./helpers";

const IDS = ["overview", "voice", "logo", "colors", "typography", "visual-language", "motion", "applications"];

/** The heading is on screen, below everything that sticks to the top. */
async function expectClear(page: Page, id: string) {
  await expect
    .poll(() =>
      page.evaluate((id) => {
        const h = document.getElementById(id)!.getBoundingClientRect();
        const bars = [...document.querySelectorAll(".lf-nav, .lf-bk-jump")].map((b) => b.getBoundingClientRect().bottom);
        return h.top >= Math.max(...bars) && h.bottom <= innerHeight;
      }, id),
    )
    .toBe(true);
}
/** Opens the page and waits for its controls to work, not only to show. */
async function open(page: Page, path = "/brand") {
  await page.goto(path);
  await page.waitForFunction(() => {
    const last = document.querySelector(".lf-bk-eases > button");
    return !!last && Object.keys(last).some((k) => k.startsWith("__reactProps"));
  });
}
const rail = (page: Page) => page.getByRole("navigation", { name: "On this page" });

test("every section link lands clear of the bars, marks itself, and Back and Forward follow", async ({ page }) => {
  await open(page);
  const links = rail(page).locator("li a");
  expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(IDS.map((id) => `#${id}`));
  for (const id of IDS) {
    await rail(page).locator(`a[href="#${id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`/brand#${id}$`));
    await expectClear(page, id);
    await expect(rail(page).locator("[aria-current=location]")).toHaveAttribute("href", `#${id}`);
  }
  await page.goBack();
  await expect(page).toHaveURL(/#motion$/);
  await expect(rail(page).locator("[aria-current=location]")).toHaveAttribute("href", "#motion");
  await page.goForward();
  await expect(page).toHaveURL(/#applications$/);
  await expect(rail(page).locator("[aria-current=location]")).toHaveAttribute("href", "#applications");
});

test("a direct link opens its section, survives a refresh, and scrolling adds no history", async ({ page }) => {
  for (const id of ["logo", "motion"]) {
    await page.goto("about:blank");
    await open(page, `/brand#${id}`);
    await expectClear(page, id);
    await page.reload();
    await expectClear(page, id);
  }
  const before = await page.evaluate(() => history.length);
  await page.mouse.wheel(0, 4000);
  await expect(rail(page).locator("[aria-current=location]")).toHaveAttribute("href", "#applications");
  expect(await page.evaluate(() => history.length)).toBe(before);
  await expect(page).toHaveURL(/#motion$/);
});

test("on a phone the menu shows where you are, closes on a choice, and moves the focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await expect(rail(page)).toBeHidden();
  const button = page.getByRole("button", { name: /Jump to section/ });
  const list = page.getByRole("navigation", { name: "Sections of this page" });
  for (const id of IDS) {
    await button.click();
    await list.locator(`a[href="#${id}"]`).click();
    await expect(list).toBeHidden();
    await expect(page.locator(`#${id}`)).toBeFocused();
    await expectClear(page, id);
  }
  await expect(button).toContainText("In use");

  // The keyboard: open, leave with Escape, and pick with Enter.
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(list).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
  await expect(button).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator("#overview")).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test("colors, tokens and section links copy", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page);
  const clip = () => page.evaluate(() => navigator.clipboard.readText());
  for (const button of await page.locator(".lf-bk-values button, .lf-bk-night button").all()) {
    const name = (await button.getAttribute("aria-label"))!;
    await button.click();
    await expect.poll(clip).toBe(name.replace(/^Copy [^,]*, /, ""));
  }
  await page.getByRole("button", { name: "Token", exact: true }).click();
  await page.getByRole("button", { name: "Copy Blue 700, --blue-700" }).click();
  await expect.poll(clip).toBe("--blue-700");
  await expect(page.getByText("--blue-700 copied").last()).toBeVisible();
  await page.getByRole("button", { name: "Copy a link to Logo" }).click();
  await expect.poll(clip).toMatch(/\/brand#logo$/);
});

for (const [name, kind] of [
  ["Signature reveal", "signature"],
  ["Short reveal", "short"],
] as const) {
  test(`${name} plays, pauses, replays and ends on the untouched logo`, async ({ page }) => {
    await open(page);
    const root = page.locator(`.lf-bk-reveal[data-kind=${kind}]`);
    const stage = root.locator(".lf-bk-reveal-stage");
    const controls = page.getByRole("group", { name: `${name} controls` });
    const at = page.getByRole("slider", { name: `${name}, position` });
    const end = (await at.getAttribute("max"))!;
    await stage.scrollIntoViewIfNeeded();
    const still = await stage.screenshot();
    const box = await stage.boundingBox();

    await controls.getByRole("button", { name: "Play", exact: true }).click();
    await page.waitForTimeout(kind === "signature" ? 700 : 120);
    await controls.getByRole("button", { name: "Pause" }).click();
    const held = await at.inputValue();
    expect(Number(held)).toBeGreaterThan(0);
    expect(Number(held)).toBeLessThan(Number(end));
    await page.waitForTimeout(300);
    expect(await at.inputValue()).toBe(held);
    expect(await stage.boundingBox()).toEqual(box);

    await controls.getByRole("button", { name: "Play", exact: true }).click();
    await expect(at).toHaveValue(end);
    for (let i = 0; i < 2; i++) {
      await controls.getByRole("button", { name: "Replay" }).click();
      await expect.poll(async () => Number(await at.inputValue())).toBeLessThan(Number(end));
      await expect(at).toHaveValue(end);
    }
    // Same pixels as before it ever played, and nothing left on the artwork.
    expect((await stage.screenshot()).equals(still)).toBe(true);
    expect(await root.locator("svg.lf-bk-reveal-logo > path").evaluateAll((ps) => ps.flatMap((p) => p.getAttributeNames()))).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/transform|opacity|clip-path|mask/)]),
    );
  });
}

test("the reveal's last frame before it stops already looks like the logo", async ({ page }) => {
  await open(page);
  const same = await page.locator(".lf-bk-reveal").evaluateAll((roots) =>
    roots.map((root) => {
      const input = root.querySelector("input")!;
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      const seek = (v: number) => {
        set.call(input, String(v));
        input.dispatchEvent(new Event("input", { bubbles: true }));
      };
      seek(Number(input.max) - 10);
      const letters = [...root.querySelectorAll("[data-letter]")].map((l) => Number(l.getAttribute("opacity")));
      const answer = Number(root.querySelector("clipPath:nth-of-type(2) rect")!.getAttribute("width"));
      return letters.every((o) => o > 0.99) && answer > 480;
    }),
  );
  expect(same).toEqual([true, true]);
});

test("with reduced motion nothing plays until asked, and then it does", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/brand#motion");
  const at = page.getByRole("slider", { name: "Signature reveal, position" });
  await page.waitForTimeout(600);
  await expect(at).toHaveValue("2000");
  await page.getByRole("group", { name: "Signature reveal controls" }).getByRole("button", { name: "Play", exact: true }).click();
  await expect.poll(async () => Number(await at.inputValue())).toBeLessThan(2000);
  await expect(at).toHaveValue("2000");
});

test("without scripts the logo, the text and the section links are all there", async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false, baseURL })).newPage();
  await page.goto("/brand");
  await expect(page.locator(".lf-bk-reveal[data-kind=signature] svg.lf-bk-reveal-logo")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Motion", exact: true })).toBeVisible();
  await expect(rail(page).locator("li a")).toHaveCount(IDS.length);
});

test("every picture loads, and the page has no serious accessibility problems", async ({ page }) => {
  await open(page);
  for (const img of await page.locator("#lf-main img").all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  }
  await expectAccessible(page, { include: "#lf-main" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: /Jump to section/ }).click();
  await expectAccessible(page, { include: "#lf-main" });
});
