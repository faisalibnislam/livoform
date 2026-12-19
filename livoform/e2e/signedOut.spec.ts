import { expect, test } from "@playwright/test";

const signIn = (code: string) => `/signin?next=${encodeURIComponent(`/app/forms?lf_refused=${code}`)}`;

test("a session that ends while the app is open leads to sign in, then back to the page", async ({ page }) => {
  await page.goto("/app/forms?lf_refused=session-ended");
  await page.waitForURL(`**${signIn("session-ended")}`);
  await expect(page.getByText("Something went wrong here")).toHaveCount(0);
});

test("a lost sign-in reloads the page once, then asks to sign in rather than looping", async ({ page }) => {
  let loads = 0;
  page.on("request", (r) => {
    if (r.isNavigationRequest() && r.url().includes("/app/forms?")) loads += 1;
  });
  await page.goto("/app/forms?lf_refused=signed-out");
  await page.waitForURL(`**${signIn("signed-out")}`);
  expect(loads).toBe(2);
});
