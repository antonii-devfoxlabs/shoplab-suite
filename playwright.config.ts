import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Read the settings in .env, if there is one. A setting typed in the
// terminal wins over the same one in the file.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    // The shop to test: SHOPLAB_URL if it is set, build 1.0 if not
    baseURL: process.env.SHOPLAB_URL || "https://shoplab-beige.vercel.app",
    locale: "en-US",
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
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
  ],
});
