import { type Locator, type Page } from "@playwright/test";

// The product page: where its parts are, and what a shopper does there.
// It finds and it acts. It checks nothing: every check stays in the test.
export class ProductPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly price: Locator;
  readonly quantity: Locator;
  readonly addToCartButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { level: 1 });
    this.price = page.getByTestId("product-price");
    this.quantity = page.getByLabel("Quantity");
    this.addToCartButton = page.getByRole("button", { name: "Add to Cart" });
  }

  async goto(productId: number) {
    await this.page.goto(`/products/${productId}`);
  }

  async addToCart(quantity: number) {
    await this.quantity.fill(`${quantity}`);
    await this.addToCartButton.click();
  }
}
