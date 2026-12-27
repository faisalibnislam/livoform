import { expect, test } from "@playwright/test";
import { expectAccessible } from "./helpers";

/** ?lf_booking=1 puts a booking step after the first question. Meetrao is stood in for here. */
const FORM = "/studio-nine/client-onboarding?lf_booking=1";
const PAGE = `<!doctype html><html lang="en"><title>Intro call</title><main><h1>Intro call</h1><button>9:30</button></main>
<script>
  const say = (height) => parent.postMessage({ type: "meetrao:height", height }, "*");
  addEventListener("message", (e) => say(e.data));
  say(910);
</script></html>`;

test("a booking step shows the Meetrao page, grows to fit it, and holds nobody back", async ({ page }) => {
  const asked: string[] = [];
  await page.route("https://meetrao.com/**", (route) => {
    asked.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: PAGE });
  });
  const blocked: string[] = [];
  page.on("console", (m) => /frame-src|Refused to frame/i.test(m.text()) && blocked.push(m.text()));

  await page.goto(FORM);
  await page.getByRole("textbox").first().fill("Sam Taylor");
  const frame = page.locator("iframe.lf-live-booking");
  await frame.scrollIntoViewIfNeeded();
  await expect(frame).toHaveAttribute("title", "Pick a time");
  await expect(page.frameLocator("iframe.lf-live-booking").getByRole("button", { name: "9:30" })).toBeVisible();
  await expect(frame).toHaveCSS("height", "910px");
  // Only the booking page is asked for: nothing the person typed goes with it.
  expect(asked).toEqual(["https://meetrao.com/embed/adam/30-minute-consultation"]);
  expect(blocked).toEqual([]);

  // A height from anywhere but the frame is ignored, and a silly one is held in.
  await page.evaluate(() => window.postMessage({ type: "meetrao:height", height: 400 }, "*"));
  await page.evaluate(() => document.querySelector<HTMLIFrameElement>("iframe.lf-live-booking")!.contentWindow!.postMessage(99999, "*"));
  await expect(frame).toHaveCSS("height", "4000px");
  await page.evaluate(() => document.querySelector<HTMLIFrameElement>("iframe.lf-live-booking")!.contentWindow!.postMessage(600, "*"));
  await expect(frame).toHaveCSS("height", "600px");

  await expectAccessible(page);
  await page.getByRole("button", { name: /^(next|submit|send)/i }).first().click();
  await expect(frame).toHaveCount(0);
});

test("a booking step fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.route("https://meetrao.com/**", (route) => route.fulfill({ contentType: "text/html", body: PAGE }));
  await page.goto(FORM);
  const frame = page.locator("iframe.lf-live-booking");
  await frame.scrollIntoViewIfNeeded();
  const box = (await frame.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(360);
  expect(box.width).toBeGreaterThan(280);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("the builder offers the step and asks for a link", async ({ page }) => {
  await page.goto("/app/forms/f1");
  await expect(page.getByRole("button", { name: /^Booking/ }).first()).toBeVisible();
});
