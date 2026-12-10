import { test, expect } from "../../fixtures/shop.ts";
import { CartApi } from "../../api/cart-api.ts";
import { CartTable } from "../../components/cart-table.ts";
import { cableOrganizer, deskMat } from "../../domain/products.ts";
import { addToCart } from "../../helpers/cart.ts";

test.describe("the cart badge", { tag: "@SL-4" }, () => {
  test(
    "adding a product makes it say 1",
    { tag: "@smoke" },
    async ({ catalogue }) => {
      // Act
      await catalogue.addToCart("Cable Organizer");

      // Assert
      await expect(catalogue.header.cartCount).toHaveText("1");
    },
  );
});

test.describe("the cart lines", { tag: "@SL-4" }, () => {
  test("removing Desk Mat leaves Cable Organizer", async ({ page }) => {
    // Arrange: two lines in the page's cart, added through the API
    const cableItemId = await addToCart(page.request, cableOrganizer);
    await addToCart(page.request, deskMat);
    await page.goto("/cart");
    const cartTable = new CartTable(page);

    // Act
    await cartTable.remove("Desk Mat");

    // Assert
    await expect(cartTable.row("Cable Organizer")).toHaveCount(1);
    await expect(cartTable.row("Desk Mat")).toHaveCount(0);

    // Clean up
    const removed = await new CartApi(page.request).remove(cableItemId);
    await expect(removed).toHaveStatus(200);
  });
});

test.describe("when the cart cannot load", () => {
  test("a cart answer of 500 says so", async ({ page }) => {
    // Arrange: answer the page's request for the cart with a 500
    await page.route("**/api/v1/cart", (route) =>
      route.fulfill({ status: 500 }),
    );

    // Act
    await page.goto("/cart");

    // Assert
    await expect(
      page.getByText("Something went wrong. Please try again."),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Your cart" }),
    ).toHaveCount(0);
  });

  test("a cart request with no answer says so", async ({ page }) => {
    // Arrange: fail the page's request for the cart, as a lost connection
    await page.route("**/api/v1/cart", (route) => route.abort());

    // Act
    await page.goto("/cart");

    // Assert
    await expect(
      page.getByText("The shop did not answer. Check your connection."),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Your cart" }),
    ).toHaveCount(0);
  });
});
