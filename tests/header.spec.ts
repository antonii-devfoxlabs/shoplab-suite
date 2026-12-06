import { test, expect } from "@playwright/test";
import { SiteHeader } from "../components/site-header.ts";

test.describe("the header", () => {
  test("Catalogue leads from the empty cart to the catalogue", async ({
    page,
  }) => {
    // Arrange
    await page.goto("/cart");
    await expect(page.getByText("Your cart is empty.")).toBeVisible();
    const header = new SiteHeader(page);

    // Act
    await header.openCatalogue();

    // Assert
    await expect(page).toHaveURL("/catalogue");
  });
});
