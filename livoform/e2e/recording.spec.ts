import { expect, test, type Page } from "@playwright/test";

const FORM = "/studio-nine/client-onboarding?lf_reliability=1";

function submissions(page: Page) {
  const sent: { answers: { blockId: string; fileId?: string }[] }[] = [];
  page.on("console", async (message) => {
    if (message.text().startsWith("[preview] mutation publicForm:submit")) sent.push(await message.args()[2].jsonValue());
  });
  return sent;
}

test.use({ launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } });

test("a recording can still be stopped, uploaded, played back and submitted", async ({ page }) => {
  const sent = submissions(page);
  await page.route("**/__preview_upload", (route) => route.fulfill({ json: { storageId: "storage-voice" } }));
  await page.goto(`${FORM}&lf_recording=1`);
  await page.getByRole("button", { name: "Record your answer to Your recording" }).click();
  await expect(page.locator(".lf-voice-time b")).toHaveText("0:01");
  await page.getByRole("button", { name: "Stop recording" }).click();
  await expect(page.locator(".lf-voice-status")).toContainText("Saved");
  await expect(page.locator("audio")).toHaveAttribute("src", /^blob:/);
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Answers received" })).toBeVisible();
  expect(sent[0].answers).toContainEqual(expect.objectContaining({ blockId: "voice", fileId: "storage-voice" }));
});

test("a form the browser is translating survives recording again and moving on", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/__preview_upload", (route) => route.fulfill({ json: { storageId: "storage-voice" } }));
  await page.goto(`${FORM}&lf_recording=1`);
  const record = page.getByRole("button", { name: "Record your answer to Your recording" });
  await expect(record).toBeVisible();
  // What Google Translate does: every piece of text becomes a <font>, and so does any text that appears later.
  await page.evaluate(() => {
    const swap = () => {
      const walk = document.createTreeWalker(document.querySelector("main") ?? document.body, NodeFilter.SHOW_TEXT);
      const texts: Text[] = [];
      while (walk.nextNode()) texts.push(walk.currentNode as Text);
      for (const t of texts) {
        if (!t.data.trim() || t.parentElement?.closest("font, script, style, select, textarea")) continue;
        const outer = document.createElement("font");
        const inner = document.createElement("font");
        inner.textContent = t.data;
        outer.append(inner);
        t.replaceWith(outer);
      }
    };
    swap();
    new MutationObserver(swap).observe(document.body, { childList: true, subtree: true });
  });
  await record.click();
  await page.waitForTimeout(1600);
  await page.getByRole("button", { name: "Stop recording" }).click();
  await page.getByRole("button", { name: "Record again" }).click();
  await expect(record).toBeVisible();
  await record.click();
  await page.waitForTimeout(1600);
  await page.getByRole("button", { name: "Stop recording" }).click();
  await expect(page.locator("audio")).toHaveAttribute("src", /^blob:/);
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Answers received" })).toBeVisible();
  expect(errors).toEqual([]);
});
