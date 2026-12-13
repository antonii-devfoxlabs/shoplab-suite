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
  test("three Bird Feeders cost €89.97", async () => {
    await openCartWith(driver, 23);
    const quantity = await driver.wait(
      until.elementLocated(byTestId("cart-line-23-quantity")),
      5_000,
    );
    await quantity.clear();
    await quantity.sendKeys("3");
    await driver.findElement(byTestId("cart-line-23-update")).click();
    await driver.sleep(1_000);

    const lineTotal = await driver.findElement(
      byTestId("cart-line-23-total"),
    );
    assert.equal(await lineTotal.getText(), "€89.97");
    const total = await driver.findElement(byTestId("cart-summary-total"));
    assert.equal(await total.getText(), "€89.97");
  });

  test("removing the only line empties the cart", async () => {
    await openCartWith(driver, 11);
    const remove = await driver.wait(
      until.elementLocated(byTestId("cart-line-11-remove")),
      5_000,
    );
    await remove.click();
    await driver.sleep(1_000);

    const empty = await driver.findElement(byTestId("cart-empty"));
    assert.match(await empty.getText(), /^Your cart is empty\./);
  });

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
