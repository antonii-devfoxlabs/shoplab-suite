import { mergeTests } from "@playwright/test";
import { test as customers } from "./customers.ts";
import { test as pages } from "./pages.ts";

// The fixtures of every test of the shop's pages, merged from two
// files: the page clients, and a new customer or a kept cart
export const test = mergeTests(pages, customers).extend({
  // A page test's customer signs up on the page's own request, which
  // shares the page's cookies, so the page is signed in too
  customerRequest: async ({ page }, use) => {
    await use(page.request);
  },

  // A page test's kept cart: the page gets the worker's saved cookies,
  // so the page is signed in to the kept-cart account without a sign-in
  keptCartRequest: async ({ page, keptCartState }, use) => {
    if (keptCartState) {
      await page.context().addCookies(keptCartState.cookies);
    }
    await use(page.request);
  },
});

export { expect } from "../api/expect.ts";
