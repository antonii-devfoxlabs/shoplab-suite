import { mergeTests } from "@playwright/test";
import { test as customers } from "./customers.ts";
import { test as pages } from "./pages.ts";

// The fixtures of every test of the shop's pages, merged from two
// files: the page clients, and a new customer
export const test = mergeTests(pages, customers).extend({
  // A page test's customer signs up on the page's own request, which
  // shares the page's cookies, so the page is signed in too
  customerRequest: async ({ page }, use) => {
    await use(page.request);
  },
});

export { expect } from "../api/expect.ts";
