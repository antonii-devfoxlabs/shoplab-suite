import { test, expect } from "../../fixtures/shop.ts";

test.describe("the header", () => {
  test("Catalogue leads from the empty cart to the catalogue", async ({
    page,
    header,
  }) => {
    // Arrange
    await page.goto("/cart");
    await expect(page.getByText("Your cart is empty.")).toBeVisible();

    // Act
    await header.openCatalogue();

    // Assert
    await expect(page).toHaveURL("/catalogue");
  });
});
