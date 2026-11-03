import { expect, test } from "@playwright/test";

/**
 * The site's plan names are tokens worked out when a page is drawn
 * (src/lib/planCopy.ts). Every page in the sitemap, and llms.txt, must come
 * out with none left over, in the page or its structured data. The preview
 * has Core off unless LF_PREVIEW_CORE=1, so with it off no page names Core.
 */
const TOKEN = /\{(plan|plans|price|ai|mails|core):/;

test("no page shows a plan token, and Core stays unnamed while it is not on sale", async ({ request, baseURL }) => {
  test.setTimeout(15 * 60_000);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
  expect(paths.length).toBeGreaterThan(100);
  const core = process.env.LF_PREVIEW_CORE === "1";
  const bad: string[] = [];
  const queue = [...new Set([...paths, "/llms.txt"])];
  const worker = async () => {
    for (let path = queue.shift(); path; path = queue.shift()) {
      const res = await request.get(new URL(path, baseURL).toString());
      const body = await res.text();
      if (!res.ok()) bad.push(`${path}: ${res.status()}`);
      const token = TOKEN.exec(body);
      if (token) bad.push(`${path}: ${body.slice(Math.max(0, token.index - 60), token.index + 60)}`);
      // The pricing page's own copy and the changelog's history may name Core either way.
      if (!core && path !== "/changelog" && /\bCore (is|adds|has|and Pro|plan)\b|on Core\b/.test(body)) bad.push(`${path}: names Core`);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  expect(bad).toEqual([]);
});

test("Google Sheets is named on the plan that has it, on its page and in the plan ladder", async ({ page }) => {
  const core = process.env.LF_PREVIEW_CORE === "1";
  await page.goto("/integrations/google-sheets");
  await expect(page.locator("main")).toContainText(core ? "Core" : "Pro");
  await page.goto("/features/integrations");
  const ladder = page.locator(".lf-ladder");
  await expect(ladder.locator('[data-plan="core"]')).toHaveCount(core ? 1 : 0);
  const sheets = ladder.locator(".lf-ladder-col", { hasText: "Google Sheets" });
  await expect(sheets).toHaveAttribute("data-plan", core ? "core" : "pro");
});
