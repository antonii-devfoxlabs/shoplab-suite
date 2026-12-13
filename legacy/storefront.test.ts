import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";
import { By, until, type WebDriver } from "selenium-webdriver";
import { openCartWith, shopUrl, startChrome } from "./browser.ts";

// The storefront team's Selenium tests, brought into the suite to be
// moved to Playwright one at a time. docs/migration.md says where each
// one stands. No new test is written here

let driver: WebDriver;

beforeEach(async () => {
  driver = await startChrome();
});

afterEach(async () => {
  await driver.quit();
});

function byTestId(testId: string): By {
  return By.css(`[data-testid="${testId}"]`);
}

describe("storefront", () => {
  test("the cart keeps its line after a reload", async () => {
    await openCartWith(driver, 14);
    await driver.wait(until.elementLocated(byTestId("cart-line-14")), 5_000);
    await driver.navigate().refresh();

    const line = await driver.wait(
      until.elementLocated(byTestId("cart-line-14")),
      5_000,
    );
    assert.match(await line.getText(), /Pen Holder/);
  });
});
