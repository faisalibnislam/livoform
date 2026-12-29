import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./helpers";

const rail = (page: Page) => page.getByRole("navigation", { name: "Folders" });
const row = (page: Page, title: string) => page.locator(".lf-formrow").filter({ hasText: title });
const folder = (page: Page, name: string) => rail(page).getByRole("button", { name: new RegExp(`^${name} [\\d,]+ forms?$`) });
async function open(page: Page, query: string) {
  await page.goto(`/app/forms${query}`);
  await expect(page.locator(".lf-formrow").first()).toBeVisible({ timeout: 45_000 });
}

/** Once nothing is fading in: text half way through a fade has too little contrast. */
async function checkAccessible(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations !== Infinity).length))
    .toBe(0);
  await expectAccessible(page, { exclude: ".lf-switcher-btn" });
}

test("someone with no folders sees no folder list, and can make the first one", async ({ page }) => {
  await open(page, "");
  await expect(rail(page)).toHaveCount(0);
  await page.getByRole("button", { name: "New folder" }).click();
  const box = page.getByRole("dialog", { name: "New folder" });
  await box.getByRole("button", { name: "Create folder" }).click();
  await expect(box.getByText("Give the folder a name.")).toBeVisible();
  await box.getByLabel("Folder name").fill("Clients");
  await page.keyboard.press("Enter");
  await expect(folder(page, "Clients")).toHaveAttribute("aria-current", "true");
  await expect(page.getByText("Create a form here, or move some in from the list.")).toBeVisible();
});

test("opening a folder shows its forms, stays after a reload, and search still looks everywhere", async ({ page }) => {
  await open(page, "?lf_folders=1");
  const all = await page.locator(".lf-formrow").count();
  await folder(page, "Acme Ltd").click();
  await expect(page.locator(".lf-formrow")).toHaveCount(2);
  expect(page.url()).toContain("folder=d1");
  await expect(page.locator(".lf-formrow-folder")).toHaveText(["Acme Ltd / Hiring"]);
  await checkAccessible(page);
  await page.reload();
  await expect(page.locator(".lf-formrow")).toHaveCount(2, { timeout: 45_000 });
  await page.getByRole("textbox", { name: "Search forms" }).fill("e");
  await expect.poll(() => page.locator(".lf-formrow").count()).toBeGreaterThan(2);
  await folder(page, "All forms").click();
  await expect(page.locator(".lf-formrow")).toHaveCount(all);
  expect(page.url()).not.toContain("folder=");
});

test("several forms are ticked and moved together", async ({ page }) => {
  await open(page, "?lf_folders=1&folder=none");
  const picks = page.locator(".lf-formrow").getByRole("checkbox");
  const n = await picks.count();
  await page.locator(".lf-formrow .ui-checkbox, .lf-formrow label").first().click();
  const bar = page.getByRole("region", { name: "Selected forms" });
  await expect(bar).toContainText("1 form selected");
  await bar.getByRole("button", { name: /^Select all/ }).click();
  await expect(bar).toContainText(`${n} forms selected`);
  await bar.getByRole("button", { name: "Move to folder" }).click();
  const box = page.getByRole("dialog", { name: `Move ${n} forms` });
  await expect(box.getByRole("button", { name: "Move", exact: true })).toBeDisabled();
  await box.getByRole("radio", { name: "Northwind" }).check();
  await checkAccessible(page);
  await box.getByRole("button", { name: "Move", exact: true }).click();
  await expect(box).toHaveCount(0);
  await expect(page.getByText("Every form is in a folder.")).toBeVisible();
  await expect(folder(page, "Northwind")).toHaveAccessibleName(`Northwind ${n} forms`);
});

test("a form is dragged onto a folder, or moved from its menu", async ({ page }) => {
  await open(page, "?lf_folders=1&folder=none");
  const first = page.locator(".lf-formrow").first();
  const title = (await first.locator(".lf-formrow-title").textContent())!;
  // Both in view first: a scroll after the press would pick up another row.
  await folder(page, "Northwind").scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 300);
  await expect.poll(async () => (await folder(page, "Northwind").boundingBox())!.y).toBeLessThan(560);
  await first.dragTo(folder(page, "Northwind"));
  await expect(row(page, title)).toHaveCount(0);
  await folder(page, "Northwind").click();
  await expect(row(page, title)).toBeVisible();
  await row(page, title).getByRole("button", { name: "More actions" }).click();
  await page.getByRole("menuitem", { name: "Move to folder…" }).click();
  const box = page.getByRole("dialog", { name: `Move ${title}` });
  await expect(box.getByRole("radio", { name: /Northwind/ })).toBeChecked();
  await box.getByRole("radio", { name: /Not in a folder/ }).check();
  await box.getByRole("button", { name: "Move", exact: true }).click();
  await expect(row(page, title)).toHaveCount(0);
});

test("folders are renamed, nested and deleted without losing forms", async ({ page }) => {
  await open(page, "?lf_folders=1");
  const all = await page.locator(".lf-formrow").count();
  const act = async (name: string, item: string) => {
    // Scrolling closes a menu, so the page is still before one opens.
    await expect(async () => {
      await rail(page).getByRole("button", { name: `Actions for the folder ${name}` }).click();
      await page.getByRole("menuitem", { name: item }).click({ timeout: 1500 });
    }).toPass();
  };
  await act("Northwind", "Rename");
  await page.getByLabel("Folder name").fill("Northwind Traders");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(folder(page, "Northwind Traders")).toBeVisible();
  // A folder inside another has no third level to offer.
  await rail(page).getByRole("button", { name: "Actions for the folder Hiring" }).click();
  await expect(page.getByRole("menuitem", { name: "Rename" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "New folder inside" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await act("Acme Ltd", "Delete folder");
  await expect(page.getByRole("dialog")).toContainText("No forms are deleted.");
  await page.getByRole("button", { name: "Delete folder" }).click();
  await expect(folder(page, "Acme Ltd")).toHaveCount(0);
  await expect(folder(page, "Hiring")).toBeVisible();
  await expect(page.locator(".lf-formrow")).toHaveCount(all);
});

test("a long list arrives a part at a time as it is scrolled", async ({ page }) => {
  await open(page, "?lf_folders=1&lf_many=300");
  await expect(page.locator(".lf-formrow")).toHaveCount(50);
  await page.locator(".lf-forms-more").scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator(".lf-formrow").count()).toBeGreaterThanOrEqual(100);
  await folder(page, "Northwind").click();
  await expect(page.locator(".lf-forms-more")).toContainText("50 of 150 forms");
  await page.getByRole("textbox", { name: "Search forms" }).fill("form 0299");
  await expect(page.locator(".lf-formrow")).toHaveCount(1);
});

test("a view-only member can open folders but not change them", async ({ page }) => {
  await open(page, "?lf_folders=1&lf_role=viewer");
  await folder(page, "Hiring").click();
  await expect(page.locator(".lf-formrow")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "New folder" })).toHaveCount(0);
  await expect(rail(page).getByRole("button", { name: /^Actions/ })).toHaveCount(0);
  await expect(page.locator(".lf-formrow").getByRole("checkbox")).toHaveCount(0);
});

test("the filters are titled Status", async ({ page }) => {
  await open(page, "");
  const status = page.getByRole("group", { name: "Status" });
  await expect(status.getByText("Status", { exact: true }).or(page.locator("#lf-forms-status")).first()).toBeVisible();
  await expect(status.getByRole("button", { name: /^Any status/ })).toHaveAttribute("aria-pressed", "true");
  await expect(status.getByRole("button", { name: /^Drafts/ })).toBeVisible();
});

test("on a phone the folders are one dropdown, and nothing runs off the side", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, "?lf_folders=1");
  await expect(rail(page)).toHaveCount(0);
  await page.getByRole("combobox", { name: "Folder" }).or(page.getByRole("button", { name: "Folder", exact: true })).first().click();
  await page.getByRole("option", { name: /Acme Ltd \/ Hiring/ }).click();
  await expect(page.locator(".lf-formrow")).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("only a company's owner is offered to empty its bin", async ({ page }) => {
  const empty = page.getByRole("button", { name: "Empty the bin" });
  await open(page, "?lf_folders=1");
  await page.getByRole("button", { name: /^Deleted/ }).click();
  await empty.click();
  await expect(page.getByRole("dialog", { name: "Empty this company’s bin?" })).toContainText("This cannot be undone.");
  await open(page, "?lf_folders=1&lf_role=editor");
  await page.getByRole("button", { name: /^Deleted/ }).click();
  await expect(page.getByText("Forms here are kept for 60 days")).toBeVisible();
  await expect(empty).toHaveCount(0);
});
