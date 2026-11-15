import { expect, test } from "@playwright/test";

test.use({ timezoneId: "Pacific/Auckland" });

for (const [route, expected] of [
  ["/app/templates", "Search templates"],
  ["/app/settings", "Recent security activity"],
  ["/app/responses", "Responses"],
]) {
  test(`${route} renders without runtime or hydration errors across timezones`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" && /hydrat|server rendered|TypeError/i.test(m.text())) errors.push(m.text());
    });
    await page.goto(route);
    if (route === "/app/templates") {
      await expect(page.getByPlaceholder(expected)).toBeVisible();
      await expect(page.getByText("Contact Form", { exact: true })).toBeVisible();
    } else {
      await expect(page.getByRole("heading", { name: expected, exact: true })).toBeVisible();
    }
    if (route === "/app/responses") {
      const cell = page.locator("td.lf-table-quiet[title]").first();
      await expect(cell).toHaveAttribute("title", /[AP]M$/);
      const at = await cell.locator("time").getAttribute("datetime");
      const formatted = await page.evaluate((at) => {
        const date = new Date(at!);
        return date.toLocaleString("en-US", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
      }, at);
      // The title must use the browser's timezone instead of the server's.
      await expect(cell).toHaveAttribute("title", formatted);
    }
    expect(errors).toEqual([]);
  });
}
