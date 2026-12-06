import { test, expect } from "@playwright/test";
import { CataloguePage } from "../pages/catalogue-page.ts";
import { SiteHeader } from "../components/site-header.ts";
import { CartTable } from "../components/cart-table.ts";

test.describe("the product page", () => {
  test("choosing 3 Desk Mats makes the badge say 3", async ({ page }) => {
    // Arrange
    await page.goto("/products/11");

    // Act
    await page.getByLabel("Quantity").fill("3");
    await page.getByRole("button", { name: "Add to Cart" }).click();

    // Assert
    const header = new SiteHeader(page);
    await expect(header.cartCount).toHaveText("3");
  });

  test("adding Desk Mat puts one line in the cart", async ({ page }) => {
    // Arrange
    await page.goto("/products/11");

    // Act
    const addAnswered = page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        response.url().includes("/api/v1/cart/items"),
    );
    await page.getByRole("button", { name: "Add to Cart" }).click();
    const addResponse = await addAnswered;
    await page.goto("/cart");

    // Assert
    expect(addResponse.status()).toBe(201);
    const cartTable = new CartTable(page);
    await expect(cartTable.line("Desk Mat")).toHaveCount(1);
  });

  test("Desk Mat opens in a new tab", async ({ page, context }) => {
    // Arrange
    const catalogue = new CataloguePage(page);
    await catalogue.goto();

    // Act
    const tabOpened = context.waitForEvent("page");
    await catalogue
      .productLink("Desk Mat")
      .click({ modifiers: ["ControlOrMeta"] });
    const productTab = await tabOpened;

    // Assert
    const heading = productTab.getByRole("heading", { level: 1 });
    await expect(heading).toHaveText("Desk Mat");
  });
});
