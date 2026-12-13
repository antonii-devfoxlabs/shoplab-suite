import { test, expect } from "../../fixtures/shop.ts";
import { CartTable } from "../../components/cart-table.ts";
import { birdFeeder } from "../../domain/products.ts";
import { addToCart } from "../../helpers/cart.ts";

test.describe("the cart quantity", { tag: "@SL-4" }, () => {
  // Desk Mat's line total in euros, and the quantity typed, are checked
  // by the cart table's component tests in shoplab-services

  test("changing Bird Feeder to 3 triples its total", async ({ page }) => {
    // Arrange: one Bird Feeder in the page's cart, added through the API
    await addToCart(page.request, birdFeeder);
    await page.goto("/cart");
    const cartTable = new CartTable(page);

    // Act
    await cartTable.changeQuantity("Bird Feeder", 3);

    // Assert
    const birdFeederTotal = page.getByTestId(
      `cart-line-${birdFeeder.id}-total`,
    );
    await expect(birdFeederTotal).toHaveText("€89.97");
    // The cart's total too: the storefront test checked it, and a wrong
    // delivery price changes the total but not the line
    const cartTotal = page.getByTestId("cart-summary-total");
    await expect(cartTotal).toHaveText("€89.97");
  });
});
