import { test, expect } from "@playwright/test";
import { CataloguePage } from "../pages/catalogue-page.ts";
import { CartTable } from "../components/cart-table.ts";

test.describe("the cart badge", () => {
  test("adding a product makes it say 1", async ({ page }) => {
    // Arrange
    const catalogue = new CataloguePage(page);
    await catalogue.goto();

    // Act
    await catalogue.addToCart("Cable Organizer");

    // Assert
    await expect(catalogue.header.cartCount).toHaveText("1");
  });
});

test.describe("the cart lines", () => {
  test("removing Desk Mat leaves Cable Organizer", async ({ page }) => {
    // Arrange: two lines in the page's cart, added through the API
    const cableAdded = await page.request.post("/api/v1/cart/items", {
      data: { productId: 10, quantity: 1 },
    });
    expect(cableAdded.status()).toBe(201);
    const deskMatAdded = await page.request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(deskMatAdded.status()).toBe(201);
    await page.goto("/cart");
    const cartTable = new CartTable(page);

    // Act
    await cartTable.remove("Desk Mat");

    // Assert
    await expect(cartTable.line("Cable Organizer")).toHaveCount(1);
    await expect(cartTable.line("Desk Mat")).toHaveCount(0);

    // Clean up
    const cableBody = await cableAdded.json();
    const cableItemId = cableBody.cart.lines[0].itemId;
    const removed = await page.request.delete(
      `/api/v1/cart/items/${cableItemId}`,
    );
    expect(removed.status()).toBe(200);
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
