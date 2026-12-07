import { test, expect } from "../../fixtures/shop.ts";
import { CartTable } from "../../components/cart-table.ts";
import { addToCart } from "../../helpers/cart.ts";

test.describe("the cart quantity", { tag: "@SL-4" }, () => {
  test("changing Desk Mat to 2 doubles its total", async ({
    catalogue,
    page,
  }) => {
    // Arrange
    await catalogue.addToCart("Cable Organizer");
    await expect(catalogue.header.cartCount).toHaveText("1");
    await catalogue.addToCart("Desk Mat");
    await expect(catalogue.header.cartCount).toHaveText("2");
    await catalogue.header.openCart();
    const cartTable = new CartTable(page);

    // Act
    const updateAnswered = page.waitForResponse(
      (response) =>
        response.request().method() === "PATCH" &&
        response.url().includes("/api/v1/cart/items/"),
    );
    await cartTable.changeQuantity("Desk Mat", 2);
    const updateResponse = await updateAnswered;

    // Assert
    expect(updateResponse.status()).toBe(200);
    const deskMatTotal = page.getByTestId("cart-line-11-total");
    await expect(deskMatTotal).toHaveText("€44.00");
  });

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
