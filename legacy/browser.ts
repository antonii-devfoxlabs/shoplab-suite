import { Builder, type WebDriver } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { runsOnCi, settings } from "../config/settings.ts";

// The storefront team's own start-up code, as they wrote it: a fresh,
// headless Chrome for each test
export async function startChrome(): Promise<WebDriver> {
  const options = new chrome.Options();
  options.addArguments("--headless=new", "--window-size=1280,720");
  // The pipeline's container runs as root, and Chrome will not start its
  // sandbox for root. Playwright starts Chromium without it by default
  if (runsOnCi) options.addArguments("--no-sandbox");
  return new Builder().forBrowser("chrome").setChromeOptions(options).build();
}

// An address in the shop under test, from the suite's settings
export function shopUrl(path: string): string {
  return new URL(path, settings.SHOPLAB_URL).href;
}

// Puts a product in a new cart through the API, and gives the browser
// that cart's cookie
export async function openCartWith(
  driver: WebDriver,
  productId: number,
): Promise<void> {
  const answer = await fetch(shopUrl("/api/v1/cart/items"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ productId, quantity: 1 }),
  });
  const [name, value] = answer.headers
    .getSetCookie()[0]
    .split(";")[0]
    .split("=");
  await driver.get(shopUrl("/"));
  await driver.manage().addCookie({ name, value });
  await driver.get(shopUrl("/cart"));
}
