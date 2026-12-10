import { test, expect } from "../../fixtures/shop.ts";
import { CartTable } from "../../components/cart-table.ts";
import { deskMat } from "../../domain/products.ts";
import { ProductPage } from "../../pages/product-page.ts";

test.describe("the product page", () => {
  test(
    "choosing 3 Desk Mats makes the badge say 3",
    { tag: "@SL-4" },
    async ({ productPage, header }) => {
      // Arrange
      await productPage.goto(deskMat.id);

      // Act
      await productPage.addToCart(3);

      // Assert
      await expect(header.cartCount).toHaveText("3");
    },
  );

  test(
    "adding Desk Mat puts one line in the cart",
    { tag: "@SL-4" },
    async ({ page, productPage }) => {
      // Arrange
      await productPage.goto(deskMat.id);

      // Act
      const addAnswered = page.waitForResponse(
        (response) =>
          response.request().method() === "POST" &&
          response.url().includes("/api/v1/cart/items"),
      );
      await productPage.addToCart(1);
      const addResponse = await addAnswered;
      await page.goto("/cart");

      // Assert
      await expect(addResponse).toHaveStatus(201);
      const cartTable = new CartTable(page);
      await expect(cartTable.row("Desk Mat")).toHaveCount(1);
    },
  );

  test("Desk Mat opens in a new tab", async ({ catalogue, context }) => {
    // Act
    const tabOpened = context.waitForEvent("page");
    await catalogue
      .productLink("Desk Mat")
      .click({ modifiers: ["ControlOrMeta"] });
    const productTab = await tabOpened;

    // Assert
    const productInTab = new ProductPage(productTab);
    await expect(productInTab.heading).toHaveText("Desk Mat");
  });
});
