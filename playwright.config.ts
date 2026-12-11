import { defineConfig, devices } from "@playwright/test";
import { settings } from "./config/settings.ts";

export default defineConfig({
  testDir: "./tests",
  // Hand the tests to the workers one at a time, not a whole file at a
  // time. Safe only because every test stands on its own (lesson 10.5)
  fullyParallel: true,
  timeout: 30_000,
  // No retries: a test that passes only on a second try is flaky. Find
  // its cause and fix it; a retry would only hide it (lesson 9.5).
  retries: 0,
  expect: { timeout: 5_000 },
  // Two reports of every run: a line per test in the terminal, and an
  // HTML report in playwright-report/ to open after it (lesson 10.4).
  // The third is for scripts: every result in one JSON file, which the
  // pipeline's report job reads (lesson 2.8.4)
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    ["json", { outputFile: "test-results/results.json" }],
  ],
  use: {
    // The shop to test, from the settings: build 1.0 unless you say
    // otherwise (config/settings.ts)
    baseURL: settings.SHOPLAB_URL,
    locale: "en-US",
    // One time zone on every machine, so a page shows the same times on a
    // laptop and on CI. Not UTC: the shop keeps its times in UTC, and a
    // page that forgot to turn them into local time would still look
    // right in UTC (lesson 2.4.5)
    timezoneId: "Europe/Kyiv",
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    // Keep evidence of failed tests only: a screenshot of the last page
    // and a trace of every step. A test that passes leaves nothing.
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    // First the account pool for this run's workers, then the shared
    // customer, which signs in to the pool's shared account
    {
      name: "seed",
      testMatch: "seed.setup.ts",
    },
    {
      name: "setup",
      testMatch: "auth.setup.ts",
      dependencies: ["seed"],
    },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
    },
  ],
});
