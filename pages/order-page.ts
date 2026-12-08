import { type Locator, type Page } from "@playwright/test";

// The page of one order, which opens after Place Order. It finds and it
// acts. It checks nothing: every check stays in the test.
export class OrderPage {
  readonly page: Page;
  readonly cancelOrderButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.cancelOrderButton = page.getByRole("button", {
      name: "Cancel Order",
    });
  }

  // The order's line of one product, found by the product's name
  line(name: string) {
    return this.page.getByRole("cell", { name });
  }
}
