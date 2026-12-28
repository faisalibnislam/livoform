import { expect, test } from "@playwright/test";
import { expectAccessible } from "./helpers";

/** The screen an app sends someone to, to be let in. The app and its answers are stood in for here. */
const CONNECT =
  "/connect?client_id=lab&redirect_uri=http%3A%2F%2Flocalhost%3A3217%2Fconnected&response_type=code&code_challenge=abc&code_challenge_method=S256&scope=forms%3Aread+responses%3Aread&state=s1";

test("a session that owes its two-factor code is asked for it before the app is", async ({ page }) => {
  await page.goto(`${CONNECT}&lf_gate=2fa`);
  await expect(page.getByRole("heading", { name: "One more step" })).toBeVisible();
  await expect(page.getByLabel("Six-digit code")).toBeVisible();
  await expect(page.getByRole("button", { name: "Allow" })).toHaveCount(0);
});

for (const [why, says] of [
  ["session-ended", "You are signed out. Sign in, then allow the app again."],
  ["2fa", "Enter your two-factor code first. Reload this page and it will ask for it."],
  ["app", "This app could not be checked. Start again from the app."],
  ["down", "Livoform could not finish this. Try Allow again in a moment."],
] as const) {
  test(`Allow says what is wrong: ${why}`, async ({ page }) => {
    await page.goto(`${CONNECT}&lf_approve=${why}`);
    await page.getByRole("button", { name: "Allow" }).click();
    await expect(page.getByRole("alert").filter({ hasText: says })).toBeVisible();
    await expect(page.getByRole("button", { name: "Allow" })).toBeEnabled();
    if (why === "session-ended") {
      await expectAccessible(page);
      await page.getByRole("button", { name: "Sign in" }).click();
      await page.waitForURL((u) => u.pathname === "/signin" && (u.searchParams.get("next") ?? "").startsWith("/connect?client_id=lab"));
    }
  });
}

test("closing the confirm window says nothing was shared, and Allow opens it again", async ({ page }) => {
  await page.goto(`${CONNECT}&lf_approve=reauth`);
  await page.getByRole("button", { name: "Allow" }).click();
  const box = page.getByRole("dialog", { name: "Confirm it’s you" });
  await box.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "You did not confirm it’s you, so nothing was shared." })).toBeVisible();
  await page.getByRole("button", { name: "Allow" }).click();
  await expect(box).toBeVisible();
});
