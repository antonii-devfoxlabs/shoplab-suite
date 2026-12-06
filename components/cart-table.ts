import { type Locator, type Page } from "@playwright/test";

// The cart's table: one row for each product in the cart.
// Every part is found inside the table, never on the whole page.
export class CartTable {
  readonly root: Locator;

  constructor(page: Page) {
    this.root = page.getByRole("table");
  }

  // The row of one product, found by the product's name
  row(name: string) {
    return this.root.getByRole("row").filter({ hasText: name });
  }

  async changeQuantity(name: string, quantity: number) {
    await this.row(name).getByRole("spinbutton").fill(`${quantity}`);
    await this.row(name).getByRole("button", { name: "Update" }).click();
  }

  async remove(name: string) {
    await this.row(name).getByRole("button", { name: "Remove" }).click();
  }
}
