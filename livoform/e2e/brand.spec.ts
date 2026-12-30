import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./helpers";

const IDS = ["overview", "sky", "voice", "logo", "livoform-ai", "colors", "typography", "visual-language", "motion", "merch", "social", "applications"];

/** The heading is on screen, below everything that sticks to the top. */
async function expectClear(page: Page, id: string) {
  await expect
    .poll(() =>
      page.evaluate((id) => {
        const h = document.getElementById(id)!.getBoundingClientRect();
        // The section menu waits further down the page until it sticks, so only what starts above the heading counts.
        const bars = [...document.querySelectorAll(".lf-nav, .lf-bk-jump")].map((b) => b.getBoundingClientRect()).filter((b) => b.top <= h.top);
        return h.top >= Math.max(...bars.map((b) => b.bottom)) && h.bottom <= innerHeight;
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
/**
 * The biggest difference in any channel between two pictures, 0 to 255. A logo
 * that sits on part of a pixel can have its edges smoothed a hair differently
 * each time it is drawn (6 at most, seen here), which nobody can see.
 */
const furthestApart = (page: Page, a: Buffer, b: Buffer) =>
  page.evaluate(
    async (pics) => {
      const [x, y] = await Promise.all(
        pics.map(async (p) => {
          const img = new Image();
          img.src = `data:image/png;base64,${p}`;
          await img.decode();
          const c = new OffscreenCanvas(img.width, img.height).getContext("2d")!;
          c.drawImage(img, 0, 0);
          return c.getImageData(0, 0, img.width, img.height).data;
        }),
      );
      return x!.length === y!.length ? x!.reduce((most, v, i) => Math.max(most, Math.abs(v - y![i]!)), 0) : 255;
    },
    [a.toString("base64"), b.toString("base64")],
  );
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
  await expect(page).toHaveURL(/#social$/);
  await expect(rail(page).locator("[aria-current=location]")).toHaveAttribute("href", "#social");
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
  await page.mouse.wheel(0, 20000);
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
  await page.keyboard.press("Tab"); // Pause motion
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator("#overview")).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test("colors, tokens and section links copy", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page);
  const clip = () => page.evaluate(() => navigator.clipboard.readText());
  const copyAll = async (within: string) => {
    for (const button of await page.locator(`${within} button`).all()) {
      const name = (await button.getAttribute("aria-label"))!;
      await button.click();
      await expect.poll(clip).toBe(name.replace(/^Copy [^,]*, /, ""));
    }
  };
  await page.getByRole("button", { name: "Pause motion" }).click();
  for (const name of ["Ink", "White", "Paper", "Sky", "Deep blue"]) {
    await page.getByRole("group", { name: "Main colors" }).getByRole("button", { name }).click();
    await expect(page.getByRole("button", { name: `Copy ${name} HEX` })).toBeVisible();
    await copyAll(".lf-bk-values");
  }
  await copyAll(".lf-bk-night");
  await page.getByRole("button", { name: "Token", exact: true }).click();
  await page.getByRole("button", { name: "Copy Blue 700, --blue-700" }).click();
  await expect.poll(clip).toBe("--blue-700");
  await expect(page.getByText("--blue-700 copied").last()).toBeVisible();
  await page.getByRole("button", { name: "Copy a link to Logo" }).click();
  await expect.poll(clip).toMatch(/\/brand#logo$/);
});

test("the sky goes round the day by itself, and follows the slider and the buttons", async ({ page }) => {
  await open(page, "/brand#sky");
  const day = page.getByRole("group", { name: "Time of day" });
  const at = page.getByRole("slider", { name: "Time of day" });
  const hello = page.locator(".lf-bk-day-hello");
  const showing = page.locator(".lf-bk-day-sky [data-state=on]");
  const start = Number(await at.inputValue());
  await expect.poll(async () => Number(await at.inputValue())).toBeGreaterThan(start + 30);
  await expect(hello).toHaveText("Good afternoon, Maya");

  for (const [name, text, clock] of [
    ["Morning", "Good morning, Maya", "9:00am"],
    ["Afternoon", "Good afternoon, Maya", "3:00pm"],
    ["Evening", "Good evening, Maya", "9:00pm"],
  ] as const) {
    await day.getByRole("button", { name }).click();
    await expect(hello).toHaveText(text);
    await expect(page.locator(".lf-bk-day-clock")).toHaveText(clock);
    await expect(showing).toHaveCount(1);
  }
  await at.focus();
  await page.keyboard.press("Home");
  await expect(hello).toHaveText("Good morning, Maya");
  await expect(at).toHaveAttribute("aria-valuetext", "6:00 am");
  // Held by hand until Play.
  await page.waitForTimeout(500);
  await expect(at).toHaveValue("360");
  await page.keyboard.press("End");
  await expect(hello).toHaveText("Good evening, Maya");
  // Past midnight it starts the next morning.
  await day.getByRole("button", { name: "Play the day" }).click();
  await expect(hello).toHaveText("Good morning, Maya");
});

test("the loops run on their own, and one button holds them all", async ({ page }) => {
  await open(page, "/brand#livoform-ai");
  const mood = page.locator(".lf-bk-moods [aria-pressed=true]");
  await expect(mood).toHaveText("Thinking", { timeout: 8000 });
  await page.getByRole("button", { name: "Pause motion" }).click();
  const held = (await mood.textContent())!;
  await page.waitForTimeout(3500);
  await expect(mood).toHaveText(held);
  const running = () =>
    page.evaluate(() => document.getAnimations().filter((a) => {
      const el = (a.effect as KeyframeEffect).target;
      return a.playState === "running" && a.timeline instanceof DocumentTimeline && !!el?.closest(".lf-bk-main") && a instanceof CSSAnimation;
    }).length);
  expect(await running()).toBe(0);
  // A choice still shows while everything is held.
  await page.getByRole("group", { name: "Livoform AI moods" }).getByRole("button", { name: "Done" }).click();
  await expect(page.locator(".lf-bk-chat-log p").last()).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "Play motion" }).click();
  await expect.poll(running).toBeGreaterThan(10);
});

for (const [name, kind] of [
  ["Signature reveal", "signature"],
  ["Short reveal", "short"],
] as const) {
  test(`${name} loops, pauses, and ends on the untouched logo`, async ({ page }) => {
    await open(page);
    const root = page.locator(`.lf-bk-reveal[data-kind=${kind}]`);
    const stage = root.locator(".lf-bk-reveal-stage");
    const at = page.getByRole("slider", { name: `${name}, position` });
    const end = (await at.getAttribute("max"))!;
    const button = root.getByRole("button", { name: /^(Play|Pause)/ });
    await stage.scrollIntoViewIfNeeded();
    for (let i = 0; i < 2; i++) {
      await expect.poll(async () => Number(await at.inputValue()), { intervals: [30] }).toBeLessThan(Number(end));
      await expect(at).toHaveValue(end);
    }
    await button.click();
    const held = await at.inputValue();
    await page.waitForTimeout(2200);
    expect(await at.inputValue()).toBe(held);

    // Asked for once, with reduced motion on: it looks the same after as before.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await stage.scrollIntoViewIfNeeded();
    const before = await stage.screenshot();
    await expect(async () => {
      await button.click();
      await expect.poll(async () => Number(await at.inputValue()), { intervals: [30], timeout: 1000 }).toBeLessThan(Number(end));
    }).toPass();
    await expect(at).toHaveValue(end);
    await expect(button).toHaveText(/^Play/);
    expect(await furthestApart(page, before, await stage.screenshot())).toBeLessThanOrEqual(8);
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

test("with reduced motion nothing moves by itself", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/brand#sky");
  const day = page.getByRole("slider", { name: "Time of day" });
  const start = await day.inputValue();
  await page.waitForTimeout(1200);
  await expect(day).toHaveValue(start);
  await page.getByRole("group", { name: "Time of day" }).getByRole("button", { name: "Evening" }).click();
  await expect(page.locator(".lf-bk-day-hello")).toHaveText("Good evening, Maya");
  expect(await page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect).target?.closest(".lf-bk-main")).length)).toBe(0);
});

test("each easing dot stays on the curve drawn behind it", async ({ page }) => {
  await open(page, "/brand#motion");
  const off = await page.locator(".lf-bk-ease-graph").evaluateAll((graphs) =>
    graphs.flatMap((g) => {
      const line = g.querySelector<SVGPathElement>(".lf-bk-ease-line")!;
      const box = g.getBoundingClientRect();
      const moves = g.getAnimations({ subtree: true });
      return [0.15, 0.4, 0.75].map((x) => {
        // The run across takes 12% to 52% of the 2.6 s cycle.
        moves.forEach((a) => {
          a.pause();
          a.currentTime = 2600 * (0.12 + 0.4 * x);
        });
        const dot = g.querySelector("i")!.getBoundingClientRect();
        const at = [((dot.x + dot.width / 2 - box.x) / box.width) * 100, ((dot.y + dot.height / 2 - box.y) / box.height) * 100] as const;
        const all = line.getTotalLength();
        return Math.min(...Array.from({ length: 400 }, (_, i) => {
          const p = line.getPointAtLength((all * i) / 399);
          return Math.hypot(p.x - at[0], p.y - at[1]);
        }));
      });
    }),
  );
  expect(off).toHaveLength(9);
  expect(Math.max(...off)).toBeLessThan(1);
});

test("one post follows the day, three stay still, and none uses a gradient", async ({ page }) => {
  await open(page, "/brand#social");
  const posts = page.locator(".lf-bk-posts");
  await posts.scrollIntoViewIfNeeded();
  const sky = posts.locator(".lf-bk-live");
  await expect(sky).toHaveCount(1);
  const first = await sky.getAttribute("data-hour");
  await expect.poll(() => sky.getAttribute("data-hour")).not.toBe(first);
  for (const id of ["question", "stars", "shirt"]) {
    expect(await posts.locator(`[data-post="${id}"]`).evaluate((e) => e.getAnimations({ subtree: true }).length), id).toBe(0);
  }
  const gradients = await posts
    .locator("*")
    .evaluateAll((all) => all.filter((e) => getComputedStyle(e).backgroundImage.includes("gradient")).length);
  expect(gradients).toBe(0);
});

test("the merch stays still", async ({ page }) => {
  await open(page, "/brand#merch");
  const merch = page.locator(".lf-bk-merch");
  await merch.scrollIntoViewIfNeeded();
  const running = await merch.evaluate((e) => e.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations === Infinity).length);
  expect(running).toBe(0);
});

test("without scripts the logo, the text and the section links are all there", async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false, baseURL })).newPage();
  await page.goto("/brand");
  await expect(page.locator(".lf-bk-reveal[data-kind=signature] svg.lf-bk-reveal-logo")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Motion", exact: true })).toBeVisible();
  await expect(rail(page).locator("li a")).toHaveCount(IDS.length);
});

test("every picture loads, and the page has no serious accessibility problems", async ({ page }) => {
  // Everything at rest: mid-fade text has no fair contrast to measure.
  await page.emulateMedia({ reducedMotion: "reduce" });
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
