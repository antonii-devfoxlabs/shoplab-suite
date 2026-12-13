import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import {
  Builder,
  error,
  type WebDriver,
  type WebElement,
} from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { settings } from "../../config/settings.ts";

// A browser of its own for each test, as each Playwright test gets a
// fresh context: an empty cart that no other test can reach. BiDi is on
// so a test can change the shop's answers (lesson 2.10.2)
export async function startChrome(): Promise<WebDriver> {
  const options = new chrome.Options();
  options.addArguments("--headless=new", "--window-size=1280,720");
  options.enableBidi();
  return new Builder().forBrowser("chrome").setChromeOptions(options).build();
}

// An address in the shop under test, from the suite's settings
export function shopUrl(path: string): string {
  return new URL(path, settings.SHOPLAB_URL).href;
}

// Waits for an element's text. When the wait runs out, the error says
// what the page showed, which until.elementTextIs does not
export async function waitForText(
  driver: WebDriver,
  element: WebElement,
  text: string,
): Promise<void> {
  let shown = "";
  try {
    await driver.wait(async () => {
      shown = await element.getText();
      return shown === text;
    }, 5_000);
  } catch (failure) {
    if (!(failure instanceof error.TimeoutError)) throw failure;
    throw new Error(`Waited 5 s for the text "${text}", saw "${shown}"`);
  }
}

// Keeps a picture of the page a failed test ended on, as Playwright's
// screenshot: "only-on-failure" does
export async function keepScreenshot(
  driver: WebDriver,
  testName: string,
): Promise<string> {
  const path = `test-results/selenium/${testName.replaceAll(" ", "-")}.png`;
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, await driver.takeScreenshot(), "base64");
  return path;
}
