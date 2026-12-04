import { test, expect } from "@playwright/test";

test.describe("the category list", () => {
  test("choosing a category shows it in the heading", async ({ page }) => {
    // Arrange
    await page.goto("/catalogue");

    // Act
    await page.getByLabel("Category").selectOption("Travel");

    // Assert
    await expect(page.getByTestId("catalogue-heading")).toHaveText("Travel");
  });
});
