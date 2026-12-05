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

test.describe("the cart lines", () => {
  test("removing Desk Mat leaves Cable Organizer", async ({ page }) => {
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
    await page
      .getByRole("row")
      .filter({ hasText: "Desk Mat" })
      .getByRole("button", { name: "Remove" })
      .click();

    // Assert
    await expect(
      page.getByRole("row").filter({ hasText: "Desk Mat" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("row").filter({ hasText: "Cable Organizer" }),
    ).toHaveCount(1);
  });
});
