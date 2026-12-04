import { test, expect } from "@playwright/test";

test.describe("the cart badge", () => {
  test("adding a product makes it say 1", async ({ page }) => {
    // Arrange
    await page.goto("/catalogue");

    // Act
    await page
      .getByRole("listitem")
      .filter({ hasText: "Cable Organizer" })
      .getByRole("button", { name: "Add to Cart" })
      .click();

    // Assert
    await expect(page.getByLabel("items in the cart")).toHaveText("1");
  });
});
