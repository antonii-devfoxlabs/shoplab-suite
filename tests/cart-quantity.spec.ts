import { test, expect } from "@playwright/test";

test.describe("the cart quantity", () => {
  test("changing Desk Mat to 2 doubles its total", async ({ page }) => {
    // Arrange
    await page.goto("/catalogue");
    await page
      .getByRole("listitem")
      .filter({ hasText: "Cable Organizer" })
      .getByRole("button", { name: "Add to Cart" })
      .click();
    await expect(page.getByLabel("items in the cart")).toHaveText("1");
    await page
      .getByRole("listitem")
      .filter({ hasText: "Desk Mat" })
      .getByRole("button", { name: "Add to Cart" })
      .click();
    await expect(page.getByLabel("items in the cart")).toHaveText("2");
    await page.goto("/cart");

    // Act
    await page.getByLabel("Quantity of Desk Mat").fill("2");
    const updateAnswered = page.waitForResponse(
      (response) =>
        response.request().method() === "PATCH" &&
        response.url().includes("/api/v1/cart/items/"),
    );
    await page
      .getByRole("row")
      .filter({ hasText: "Desk Mat" })
      .getByRole("button", { name: "Update" })
      .click();
    const updateResponse = await updateAnswered;

    // Assert
    expect(updateResponse.status()).toBe(200);
    const deskMatTotal = page.getByTestId("cart-line-11-total");
    await expect(deskMatTotal).toHaveText("€44.00");
  });
});
