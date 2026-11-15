import { expect, test, type Page, type Route } from "@playwright/test";

const FORM = "/studio-nine/client-onboarding?lf_reliability=1";
const pdf = (name: string) => ({ name, mimeType: "application/pdf", buffer: Buffer.from("test upload") });

function submissions(page: Page) {
  const sent: { answers: { blockId: string; fileId?: string }[] }[] = [];
  page.on("console", async (message) => {
    if (message.text().startsWith("[preview] mutation publicForm:submit")) sent.push(await message.args()[2].jsonValue());
  });
  return sent;
}

test("submission waits for a selected file to finish uploading", async ({ page }) => {
  let upload: Route | undefined;
  await page.route("**/__preview_upload", (route) => { upload = route; });
  const sent = submissions(page);
  await page.goto(FORM);
  await page.getByLabel("Attachment", { exact: true }).setInputFiles(pdf("brief.pdf"));
  await expect.poll(() => !!upload).toBe(true);
  await expect(page.getByRole("button", { name: "Submit", exact: true })).toBeDisabled();
  await upload!.fulfill({ json: { storageId: "storage-brief" } });
  await expect(page.locator(".lf-live-file")).toContainText("brief.pdf");
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Answers received" })).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0].answers).toContainEqual(expect.objectContaining({ blockId: "file", fileId: "storage-brief" }));
});

test("a slower earlier upload cannot replace the file selected most recently", async ({ page }) => {
  const uploads: Route[] = [];
  await page.route("**/__preview_upload", (route) => { uploads.push(route); });
  await page.goto(FORM);
  const input = page.getByLabel("Attachment", { exact: true });
  await input.setInputFiles(pdf("old.pdf"));
  await expect.poll(() => uploads.length).toBe(1);
  await input.setInputFiles(pdf("new.pdf"));
  await expect.poll(() => uploads.length).toBe(2);
  await uploads[1].fulfill({ json: { storageId: "storage-new" } });
  await expect(page.locator(".lf-live-file")).toContainText("new.pdf");
  await uploads[0].fulfill({ json: { storageId: "storage-old" } });
  // The old response has arrived and its fetch callback has run.
  await expect(page.locator(".lf-live-file")).not.toContainText("old.pdf");
  await page.waitForTimeout(100);
  await expect(page.locator(".lf-live-file")).toContainText("new.pdf");
});

test("clearing a signature also discards its pending upload", async ({ page }) => {
  let upload: Route | undefined;
  await page.route("**/__preview_upload", (route) => { upload = route; });
  const sent = submissions(page);
  await page.goto(FORM);
  const canvas = page.locator("canvas");
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + 20, box!.y + 30);
  await page.mouse.down();
  await page.mouse.move(box!.x + 100, box!.y + 60, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => !!upload).toBe(true);
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await upload!.fulfill({ json: { storageId: "storage-cleared" } });
  await page.waitForTimeout(100);
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Answers received" })).toBeVisible();
  expect(sent[0].answers.find((a) => a.blockId === "signature")?.fileId).toBeUndefined();
});

test("an unsuccessful upload shows an error and the same file can be retried", async ({ page }) => {
  let tries = 0;
  await page.route("**/__preview_upload", (route) => route.fulfill(++tries === 1
    ? { status: 503, json: { error: "Unavailable" } }
    : { json: { storageId: "storage-retry" } }));
  await page.goto(FORM);
  const input = page.getByLabel("Attachment", { exact: true });
  await input.setInputFiles(pdf("brief.pdf"));
  await expect(page.locator("#q-file-err")).toContainText("That upload did not finish");
  await input.setInputFiles(pdf("brief.pdf"));
  await expect(page.locator(".lf-live-file")).toContainText("brief.pdf");
  await expect(page.locator("#q-file-err")).toHaveCount(0);
});

test("repeated Enter presses send a conversational form only once", async ({ page }) => {
  const sent = submissions(page);
  await page.goto(`${FORM}&lf_conversation=1`);
  const name = page.getByRole("textbox", { name: "Your name" });
  await name.fill("Sam");
  await name.press("Enter");
  await name.press("Enter");
  await name.press("Enter");
  await expect(page.getByRole("heading", { name: "Answers received" })).toBeVisible();
  expect(sent).toHaveLength(1);
});

test("ranking drags carry data and cancelled drags do not reorder on a later drop", async ({ page }) => {
  await page.goto(FORM);
  const rows = page.locator(".lf-live-rank-item");
  const data = await page.evaluateHandle(() => new DataTransfer());
  await rows.first().dispatchEvent("dragstart", { dataTransfer: data });
  expect(await data.evaluate((dt) => dt.getData("text/plain"))).toBe("Speed");
  await rows.first().dispatchEvent("dragend", { dataTransfer: data });
  await rows.last().dispatchEvent("drop", { dataTransfer: data });
  await expect(rows.first()).toContainText("Speed");
  // Put both endpoints on screen before the drag; scrolling mid-drag moves
  // the intended drop point (the signature pad makes this fixture tall).
  await rows.last().scrollIntoViewIfNeeded();
  await rows.first().dragTo(rows.last(), { sourcePosition: { x: 40, y: 20 }, targetPosition: { x: 40, y: 20 } });
  await expect(rows.last()).toContainText("Speed");
});

test("clearing a signature before PNG encoding finishes does not start an upload", async ({ page }) => {
  await page.addInitScript(() => {
    const toBlob = HTMLCanvasElement.prototype.toBlob;
    const pending: (() => void)[] = [];
    Object.assign(window, { signatureCallbacks: pending });
    HTMLCanvasElement.prototype.toBlob = function (callback, ...args) {
      toBlob.call(this, (blob) => pending.push(() => callback(blob)), ...args);
    };
  });
  let uploads = 0;
  await page.route("**/__preview_upload", (route) => { uploads++; return route.fulfill({ json: { storageId: "stale-signature" } }); });
  await page.goto(FORM);
  const canvas = page.locator("canvas");
  await canvas.waitFor();
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 30);
  await page.mouse.down();
  await page.mouse.move(box.x + 100, box.y + 60, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => page.evaluate(() => (window as unknown as { signatureCallbacks: unknown[] }).signatureCallbacks.length)).toBe(1);
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await page.evaluate(() => (window as unknown as { signatureCallbacks: (() => void)[] }).signatureCallbacks.forEach((callback) => callback()));
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Answers received" })).toBeVisible();
  expect(uploads).toBe(0);
});

test("Enter used for text composition does not submit a conversational form", async ({ page }) => {
  const sent = submissions(page);
  await page.goto(`${FORM}&lf_conversation=1`);
  const name = page.getByRole("textbox", { name: "Your name" });
  await name.fill("Sam");
  await name.dispatchEvent("keydown", { key: "Enter", code: "Enter", isComposing: true, bubbles: true });
  // Safari: the Enter that commits a candidate has isComposing false, keyCode 229.
  await name.evaluate((el) => el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 229, bubbles: true, cancelable: true })));
  await name.press("Tab");
  // A send would log within a few hundred milliseconds; give it the chance.
  await page.waitForTimeout(600);
  expect(sent).toHaveLength(0);
  await expect(page.getByRole("heading", { name: "Answers received" })).toHaveCount(0);
  await expect(name).toBeVisible();
});

test("a microphone permission granted after leaving the question immediately releases the device", async ({ page }) => {
  await page.addInitScript(() => {
    const state = { stopped: 0, recorders: 0, grant: () => {} };
    Object.assign(window, { recordingTest: state });
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: () => new Promise((resolve) => {
      state.grant = () => resolve({ getTracks: () => [{ stop: () => state.stopped++ }] });
    }) } });
    Object.defineProperty(window, "MediaRecorder", { value: class {
      static isTypeSupported() { return true; }
      constructor() { state.recorders++; }
    } });
  });
  await page.goto(`${FORM}&lf_recording=1`);
  await page.getByRole("button", { name: "Record your answer to Your recording" }).click();
  await expect(page.getByText("Allow the microphone to start…")).toBeVisible();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Answers received" })).toBeVisible();
  await page.evaluate(() => (window as unknown as { recordingTest: { grant: () => void } }).recordingTest.grant());
  await expect.poll(() => page.evaluate(() => (window as unknown as { recordingTest: { stopped: number } }).recordingTest.stopped)).toBe(1);
  expect(await page.evaluate(() => (window as unknown as { recordingTest: { recorders: number } }).recordingTest.recorders)).toBe(0);
});

test("recorder setup failures release the microphone and offer a file upload", async ({ page }) => {
  await page.addInitScript(() => {
    const state = { stopped: 0 };
    Object.assign(window, { recordingTest: state });
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: async () => ({ getTracks: () => [{ stop: () => state.stopped++ }] }) } });
    Object.defineProperty(window, "AudioContext", { value: undefined });
    Object.defineProperty(window, "webkitAudioContext", { value: undefined });
    Object.defineProperty(window, "MediaRecorder", { value: class {
      static isTypeSupported() { return true; }
      constructor() { throw new Error("Device unavailable"); }
    } });
  });
  await page.goto(`${FORM}&lf_recording=1`);
  await page.getByRole("button", { name: "Record your answer to Your recording" }).click();
  await expect(page.getByRole("button", { name: "Upload a recording" })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { recordingTest: { stopped: number } }).recordingTest.stopped)).toBe(1);
});

