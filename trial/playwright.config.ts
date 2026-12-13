import { defineConfig, devices } from "@playwright/test";
import suite from "../playwright.config.ts";

// The trial's Playwright side (lesson 2.10.6): the suite's own three
// tests, on the same terms as the Selenium side. The same installed
// Chrome, one test at a time, and no setup project: the three need no
// customer
export default defineConfig({
  ...suite,
  testDir: "../tests/ui",
  testMatch: "cart.spec.ts",
  grep: /makes it say 1|leaves Cable Organizer|answer of 500/,
  workers: 1,
  projects: [
    {
      name: "trial",
      use: { ...devices["Desktop Chrome"], channel: "chrome" },
    },
  ],
  reporter: [["list"]],
});
