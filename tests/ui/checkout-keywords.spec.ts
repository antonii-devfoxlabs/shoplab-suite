import { readFileSync } from "node:fs";
import { test, expect } from "../../fixtures/shop.ts";
import { deliveryAddress } from "../../domain/checkout.ts";
import { addToCart } from "../../helpers/cart.ts";
import { signUpCustomer } from "../../helpers/customers.ts";

// A keyword: one action of the shop, with at most one argument
type Keyword = (argument: string) => Promise<void>;

// Reads a table: one step a line, the keyword, then "|" and its argument
function readTable(fileName: string) {
  const text = readFileSync(`${import.meta.dirname}/${fileName}`, "utf8");
  return text
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => {
      const [keyword, argument = ""] = line.split("|");
      return { keyword: keyword.trim(), argument: argument.trim() };
    });
}

// The tables to run, one test each
const tables = ["empty-city.txt"];

for (const table of tables) {
  test(`runs the table ${table}`, async ({ page, checkoutPage }) => {
    // The keyword library: each keyword calls the clients below it
    const keywords: Record<string, Keyword> = {
      "sign up a new customer": async () => {
        await signUpCustomer(page.request);
      },
      "add to the cart": async (productId) => {
        await addToCart(page.request, Number(productId));
      },
      "open the checkout": () => checkoutPage.goto(),
      "fill the address": () => checkoutPage.fill(deliveryAddress),
      "empty the field": (label) => checkoutPage.field(label).fill(""),
      "place the order": () => checkoutPage.placeOrder(),
      "see the text": (words) =>
        expect(checkoutPage.text(words)).toBeVisible(),
    };

    // The table runner: finds each step's keyword and calls it
    for (const step of readTable(table)) {
      const keyword = keywords[step.keyword];
      if (keyword === undefined) {
        throw new Error(`No keyword "${step.keyword}" in the library`);
      }
      await keyword(step.argument);
    }
  });
}
