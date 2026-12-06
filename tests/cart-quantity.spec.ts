import { test, expect } from "@playwright/test";
import { CataloguePage } from "../pages/catalogue-page.ts";
import { CartTable } from "../components/cart-table.ts";

test.describe("the cart quantity", () => {
  test("changing Desk Mat to 2 doubles its total", async ({ page }) => {
    // Arrange
    const catalogue = new CataloguePage(page);
    await catalogue.goto();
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
});
