import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

// Read the settings in .env, if there is one. A setting typed in the
// terminal wins over the same one in the file.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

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
  // HTML report in playwright-report/ to open after it (lesson 10.4)
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    // The shop to test: SHOPLAB_URL if it is set, build 1.0 if not
    baseURL: process.env.SHOPLAB_URL || "https://shoplab-beige.vercel.app",
    locale: "en-US",
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    // Keep evidence of failed tests only: a screenshot of the last page
    // and a trace of every step. A test that passes leaves nothing.
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "setup",
      testMatch: "auth.setup.ts",
    },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
    },
    {
      // The feature files, turned into tests by bddgen (lesson 2.2.7)
      name: "bdd",
      testDir: defineBddConfig({
        features: "features/*.feature",
        steps: ["features/*.ts", "fixtures/bdd.ts"],
      }),
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
    },
  ],
});
