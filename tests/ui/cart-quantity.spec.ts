import { test, expect } from "../../fixtures/shop.ts";
import { CartTable } from "../../components/cart-table.ts";
import { addToCart } from "../../helpers/cart.ts";

test.describe("the cart quantity", { tag: "@SL-4" }, () => {
  // Desk Mat's line total in euros, and the quantity typed, are checked
  // by the cart table's component tests in shoplab-services

  test("changing Bird Feeder to 4 quadruples its total", async ({ page }) => {
    // Arrange: one Bird Feeder in the page's cart, added through the API
    await addToCart(page.request, 23);
    await page.goto("/cart");
    const cartTable = new CartTable(page);

    // Act
    await cartTable.changeQuantity("Bird Feeder", 4);

    // Assert
    const birdFeederTotal = page.getByTestId("cart-line-23-total");
    await expect(birdFeederTotal).toHaveText("€119.69");
  });
});
