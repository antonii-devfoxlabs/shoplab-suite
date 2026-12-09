import { type Locator, type Page } from "@playwright/test";

// The page of one order: it opens after Place Order, or at its own
// address. It finds and it acts. It checks nothing: every check stays in
// the test.
export class OrderPage {
  readonly page: Page;
  readonly status: Locator;
  readonly cancelOrderButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.status = page.getByTestId("order-status");
    this.cancelOrderButton = page.getByRole("button", {
      name: "Cancel Order",
    });
  }

  // Opens the page of one order, by the order's id
  async goto(orderId: number) {
    await this.page.goto(`/orders/${orderId}`);
  }

  // The order's line of one product, found by the product's name
  line(name: string) {
    return this.page.getByRole("cell", { name });
  }

  async cancelOrder() {
    await this.cancelOrderButton.click();
  }
}
