import { expect, test } from "@playwright/test";
import { expectAccessible } from "./helpers";

/**
 * Livoform's own date, time and dropdown controls on a published form: no
 * operating-system picker on a desktop, the phone's own on a touch screen.
 * The fixture (?lf_fields=1) has a date limited to 2026, a time, a dropdown
 * with a full place, a number and a file upload.
 */
const FORM = "/studio-nine/client-onboarding?lf_fields=1";

test.describe("on a desktop", () => {
  test.use({ locale: "en-US", timezoneId: "UTC" });

  test("a date can be typed the locale's way, or picked from the calendar with the keyboard", async ({ page }) => {
    await page.goto(FORM);
    const date = page.getByRole("textbox", { name: "When is the event?" });
    await expect(date).toBeVisible();
    await expect(page.locator('input[type="date"]')).toHaveCount(0);
    await expect(date).toHaveAttribute("placeholder", "MM/DD/YYYY");

    // Typed in the US order, and read leniently.
    await date.fill("3-14-26");
    await date.press("Tab");
    await expect(date).toHaveValue("03/14/2026");

    // Unreadable text says so.
    await date.fill("14/31/2026");
    await date.press("Tab");
    await expect(page.getByText(/Write the date like/)).toBeVisible();
    await expect(date).toHaveAttribute("aria-invalid", "true");
    await date.fill("03/14/2026");
    await date.press("Tab");
    await expect(page.getByText(/Write the date like/)).toHaveCount(0);

    // The calendar opens on the chosen day; arrows move, Enter picks.
    const open = page.getByRole("button", { name: "Choose a date" });
    await open.click();
    const dialog = page.getByRole("dialog", { name: "Choose a date" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("gridcell", { name: "Saturday, March 14, 2026" })).toBeFocused();
    await expect(dialog.getByRole("gridcell", { name: "Saturday, March 14, 2026" })).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByRole("gridcell", { name: "Sunday, March 15, 2026" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(date).toHaveValue("03/22/2026");
    await expect(open).toBeFocused();

    // Page Down moves a month; Escape closes without changing anything and hands focus back.
    await open.press("Enter");
    await expect(dialog.getByRole("gridcell", { name: "Sunday, March 22, 2026" })).toBeFocused();
    await page.keyboard.press("PageDown");
    await expect(dialog.getByRole("gridcell", { name: "Wednesday, April 22, 2026" })).toBeFocused();
    await expect(dialog.getByRole("combobox", { name: "Month" })).toHaveText(/April/);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(date).toHaveValue("03/22/2026");
    await expect(open).toBeFocused();

    // A click picks a day; the form's limits (2026 only) grey out the rest.
    await open.click();
    await dialog.getByRole("button", { name: "Next month" }).click();
    await dialog.getByRole("gridcell", { name: "Friday, April 10, 2026" }).click();
    await expect(date).toHaveValue("04/10/2026");
    await open.click();
    await dialog.getByRole("combobox", { name: "Month" }).click();
    await page.getByRole("option", { name: "January" }).click();
    await expect(dialog.getByRole("button", { name: "Previous month" })).toBeDisabled();
    await expect(dialog.getByRole("gridcell", { name: "Wednesday, December 31, 2025" })).toHaveAttribute("aria-disabled", "true");
    await expectAccessible(page);
    await dialog.getByRole("button", { name: "Clear" }).click();
    await expect(date).toHaveValue("");
  });

  test("a time is typed, and the matching quarter hours offered to pick from", async ({ page }) => {
    await page.goto(FORM);
    const time = page.getByRole("combobox", { name: "What time should we arrive?" });
    await expect(page.locator('input[type="time"]')).toHaveCount(0);
    await time.fill("2");
    const list = page.getByRole("listbox", { name: "Times" });
    await expect(list.getByRole("option")).toHaveText(["2:00 AM", "2:15 AM", "2:30 AM", "2:45 AM", "2:00 PM", "2:15 PM", "2:30 PM", "2:45 PM"]);
    await time.fill("2:3p");
    await expect(list.getByRole("option")).toHaveText(["2:30 PM"]);
    await time.press("ArrowDown");
    await time.press("Enter");
    await expect(list).toBeHidden();
    await expect(time).toHaveValue("2:30 PM");
    await time.fill("1615");
    await time.press("Tab");
    await expect(time).toHaveValue("4:15 PM");
  });

  test("a dropdown is a listbox: keyboard, type-ahead, and full places that cannot be picked", async ({ page }) => {
    await page.goto(FORM);
    const pick = page.getByRole("combobox", { name: "Which workshop?" });
    await expect(page.locator("select")).toHaveCount(0);
    await expect(pick).toHaveAttribute("aria-required", "true");
    await pick.focus();
    await page.keyboard.press("ArrowDown");
    const list = page.getByRole("listbox", { name: "Which workshop?" });
    await expect(list).toBeVisible();
    await expect(list.getByRole("option", { name: /Printmaking/ })).toHaveAttribute("aria-disabled", "true");
    await expect(list.getByText("Full")).toBeVisible();
    await expectAccessible(page);
    // Down from Pottery steps over the full Printmaking.
    await page.keyboard.press("ArrowDown");
    await expect(pick).toHaveAttribute("aria-activedescendant", (await list.getByRole("option", { name: /Weaving/ }).getAttribute("id"))!);
    await page.keyboard.press("Escape");
    await expect(list).toBeHidden();
    // Typing a letter jumps there: "w" twice goes on to Woodwork.
    await page.keyboard.press("w");
    await page.keyboard.press("w");
    await page.keyboard.press("Enter");
    await expect(pick).toHaveText(/Woodwork/);
    // A click on the full place does nothing.
    await pick.click();
    await list.getByRole("option", { name: /Printmaking/ }).click({ force: true });
    await expect(list).toBeVisible();
    await list.getByRole("option", { name: /Pottery/ }).click();
    await expect(pick).toHaveText(/Pottery/);
  });

  test("a number box has no spinner, and only takes figures", async ({ page }) => {
    await page.goto(FORM);
    const n = page.getByRole("textbox", { name: "How many people are coming?" });
    await expect(n).toHaveAttribute("inputmode", "decimal");
    await n.pressSequentially("4a2");
    await expect(n).toHaveValue("42");
  });

  test("a file dragged over the upload box lights it up, and dropping it uploads it", async ({ page }) => {
    // The preview has no storage; the upload itself is answered here.
    await page.route("**/__preview_upload", (r) => r.fulfill({ json: { storageId: "s-preview" } }));
    await page.goto(FORM);
    const zone = page.locator(".lf-live-file");
    const drop = await page.evaluateHandle(() => {
      const dt = new DataTransfer();
      dt.items.add(new File(["hello"], "brief.pdf", { type: "application/pdf" }));
      return dt;
    });
    await zone.dispatchEvent("dragenter", { dataTransfer: drop });
    await expect(zone).toHaveAttribute("data-drag", "true");
    await expect(zone).toContainText("Drop the file here");
    await zone.dispatchEvent("drop", { dataTransfer: drop });
    await expect(zone).not.toHaveAttribute("data-drag", "true");
    await expect(zone).toContainText("brief.pdf");
  });

  test("dates follow the form's language and the visitor's region", async ({ browser }) => {
    const gb = await browser.newContext({ locale: "en-GB" });
    const page = await gb.newPage();
    await page.goto(FORM);
    const date = page.getByRole("textbox", { name: "When is the event?" });
    await expect(date).toHaveAttribute("placeholder", "DD/MM/YYYY");
    await date.fill("3/4/26");
    await date.press("Tab");
    await expect(date).toHaveValue("03/04/2026");
    await page.getByRole("button", { name: "Choose a date" }).click();
    // Monday first, outside the US.
    await expect(page.getByRole("columnheader").first()).toHaveText("Mon");
    await expect(page.getByRole("gridcell", { name: "Friday, 3 April 2026" })).toHaveAttribute("aria-selected", "true");
    await gb.close();
  });
});

test.describe("on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the phone's own pickers show", async ({ page }) => {
    await page.goto(FORM);
    await expect(page.locator('input[type="date"]')).toHaveCount(1);
    await expect(page.locator('input[type="time"]')).toHaveCount(1);
    await expect(page.locator("select")).toHaveCount(1);
    await page.locator('input[type="date"]').fill("2026-05-01");
    await expect(page.locator('input[type="date"]')).toHaveValue("2026-05-01");
  });
});
