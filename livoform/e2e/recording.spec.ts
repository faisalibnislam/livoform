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
