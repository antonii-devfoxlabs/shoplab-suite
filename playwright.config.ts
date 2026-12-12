import { defineConfig, devices } from "@playwright/test";
import { settings } from "./config/settings.ts";

// The browser matrix (lesson 2.8.7): the UI tests again in the two
// other engines the shop promises (SL-9: Chrome and Edge are Chromium,
// Firefox is Gecko, Safari is WebKit), and on a phone 375 pixels wide,
// the width SL-9 names. The API tests drive no browser, so they run
// once, in the chromium project. Only when SHOPLAB_BROWSERS is all
const browserMatrix = [
  {
    name: "firefox",
    testDir: "./tests/ui",
    use: { ...devices["Desktop Firefox"] },
    dependencies: ["setup"],
  },
  {
    name: "webkit",
    testDir: "./tests/ui",
    use: { ...devices["Desktop Safari"] },
    dependencies: ["setup"],
  },
  {
    // An iPhone, emulated: WebKit with a phone's screen, touch and user
    // agent. A desktop engine, not a phone (lesson 2.8.7)
    name: "phone",
    testDir: "./tests/ui",
    use: { ...devices["iPhone SE (3rd gen)"] },
    dependencies: ["setup"],
  },
];

// Visual tests (lesson 2.9.1): each compares a screenshot with its
// baseline, a picture kept beside the test. The browser server's Linux
// browser draws both, whatever system runs the tests, so one baseline
// per screenshot is enough: the name has no system in it
const visualTests = {
  name: "visual",
  testDir: "./tests/visual",
  use: { ...devices["Desktop Chrome"] },
  dependencies: ["setup"],
  snapshotPathTemplate: "{testDir}/{testFilePath}-snapshots/{arg}{ext}",
  expect: {
    // A pixel counts as different past this colour distance. The
    // default, 0.2, let a paler grey text through; 0.1 catches it, and
    // ten runs in one image differed by no pixel (docs/visual.md)
    toHaveScreenshot: { threshold: 0.1 },
  },
};

// Accessibility checks (lessons 2.9.3, 2.9.4): a scan of each page against
// WCAG's rules, and tests of the keyboard alone. Both read what every
// browser builds the same way from the page's HTML and CSS, so they run in
// Chromium only, like the API tests. As a guest: no setup
const accessibilityTests = {
  name: "accessibility",
  testDir: "./tests/accessibility",
  use: { ...devices["Desktop Chrome"] },
};

// Page performance (lesson 2.9.6): how fast a page loads and answers a
// click, in the browser's own measures, against the budgets in
// docs/performance.md. Chromium only: it is the one engine that reports
// layout shifts. One worker: two measured pages never load at once and
// slow each other down. As a guest: no setup
const performanceTests = {
  name: "performance",
  testDir: "./tests/performance",
  use: { ...devices["Desktop Chrome"] },
  workers: 1,
};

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
    // A remote browser (lesson 2.8.8). With SHOPLAB_BROWSER_SERVER set,
    // each worker connects to that browser server instead of starting a
    // browser here. exposeNetwork sends the browser's requests for
    // localhost back through the connection, so a browser in a container
    // or far away still reaches a shop on this machine
    connectOptions: settings.SHOPLAB_BROWSER_SERVER
      ? {
          wsEndpoint: settings.SHOPLAB_BROWSER_SERVER,
          exposeNetwork: "<loopback>",
        }
      : undefined,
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
      // The visual, accessibility and performance tests have projects of
      // their own
      testIgnore: [
        "**/visual/**",
        "**/accessibility/**",
        "**/performance/**",
      ],
    },
    visualTests,
    accessibilityTests,
    performanceTests,
    ...(settings.SHOPLAB_BROWSERS === "all" ? browserMatrix : []),
  ],
});
