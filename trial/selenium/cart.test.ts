import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";
import { By, until, type WebDriver } from "selenium-webdriver";
import { AddInterceptParameters } from "selenium-webdriver/bidi/addInterceptParameters.js";
import { InterceptPhase } from "selenium-webdriver/bidi/interceptPhase.js";
import { Network } from "selenium-webdriver/bidi/network.js";
import { ProvideResponseParameters } from "selenium-webdriver/bidi/provideResponseParameters.js";
import {
  keepScreenshot,
  shopUrl,
  startChrome,
  waitForText,
} from "./browser.ts";

const waitMs = 5_000;
let driver: WebDriver;

beforeEach(async () => {
  driver = await startChrome();
});

// A failed test keeps a picture of the page it ended on
afterEach(async (context) => {
  if ("passed" in context && !context.passed) {
    console.log(`screenshot: ${await keepScreenshot(driver, context.name)}`);
  }
  await driver.quit();
});

// One product's card on the catalogue, found by the product's name
function productCard(name: string): string {
  return `//li[contains(., '${name}')]`;
}

// One product's row in the cart's table
function cartRow(name: string): string {
  return `//table//tr[contains(., '${name}')]`;
}

// Selenium sends no API requests: Node's fetch puts a product in a
// cart, and the cart's cookie is handed to the browser afterwards
async function addToCart(productId: number, cookie = ""): Promise<string> {
  const answer = await fetch(shopUrl("/api/v1/cart/items"), {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify({ productId, quantity: 1 }),
  });
  assert.equal(answer.status, 201);
  return cookie || answer.headers.getSetCookie()[0].split(";")[0];
}

describe("the cart badge", () => {
  test("adding a product makes it say 1", async () => {
    await driver.get(shopUrl("/catalogue"));
    const addButton = await driver.wait(
      until.elementLocated(
        By.xpath(
          `${productCard("Cable Organizer")}//button[.='Add to Cart']`,
        ),
      ),
      waitMs,
    );
    await addButton.click();

    const badge = await driver.findElement(
      By.css('[aria-label$="items in the cart"]'),
    );
    await waitForText(driver, badge, "1");
  });
});

describe("the cart lines", () => {
  test("removing Desk Mat leaves Cable Organizer", async () => {
    const cookie = await addToCart(10);
    await addToCart(11, cookie);
    const [name, value] = cookie.split("=");
    await driver.get(shopUrl("/"));
    await driver.manage().addCookie({ name, value });
    await driver.get(shopUrl("/cart"));

    const removeButton = await driver.wait(
      until.elementLocated(
        By.xpath(`${cartRow("Desk Mat")}//button[.='Remove']`),
      ),
      waitMs,
    );
    await removeButton.click();

    await driver.wait(
      async () =>
        (await driver.findElements(By.xpath(cartRow("Desk Mat")))).length ===
        0,
      waitMs,
      "Desk Mat is still in the cart",
    );
    const left = await driver.findElements(
      By.xpath(cartRow("Cable Organizer")),
    );
    assert.equal(left.length, 1);
  });
});

describe("when the cart cannot load", () => {
  test("a cart answer of 500 says so", async () => {
    const cartApi = shopUrl("/api/v1/cart");
    const network = await Network(driver);
    await network.addIntercept(
      new AddInterceptParameters(
        InterceptPhase.BEFORE_REQUEST_SENT,
      ).urlStringPattern(cartApi),
    );
    await network.beforeRequestSent(async (event) => {
      if (event.request.url === cartApi) {
        await network.provideResponse(
          new ProvideResponseParameters(event.request.request).statusCode(
            500,
          ),
        );
      }
    });

    await driver.get(shopUrl("/cart"));

    await driver.wait(
      until.elementLocated(
        By.xpath("//*[.='Something went wrong. Please try again.']"),
      ),
      waitMs,
    );
    const headings = await driver.findElements(
      By.xpath("//h1[.='Your cart']"),
    );
    assert.equal(headings.length, 0);
  });
});
