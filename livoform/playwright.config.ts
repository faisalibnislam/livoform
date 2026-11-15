import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests: the real pages, in Chromium, against the preview build
 * (`npm run preview`, which swaps the backend for fixtures), so they need no
 * deployment and no secrets. Run with `npm run e2e`; CI runs them on every PR.
 */
// LF_E2E_PORT runs them on another port, when a preview from another checkout
// already holds 3001.
const port = Number(process.env.LF_E2E_PORT) || 3001;

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: port === 3001 ? "npm run preview" : `LF_PREVIEW=1 npx next dev --port ${port}`,
    url: `http://localhost:${port}`,
    // Another project can already own this port. Reusing it silently tests
    // the wrong app; require an explicit opt-in for a manually started preview.
    reuseExistingServer: !process.env.CI && process.env.LF_E2E_REUSE === "1",
    timeout: 180_000,
  },
});
