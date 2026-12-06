import { test, expect } from "@playwright/test";

test.describe("the cart API", () => {
  test("adding Desk Mat puts one item in the cart", async ({ request }) => {
    // Act
    const response = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });

    // Assert
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.cart.itemCount).toBe(1);
  });

  test("changing the Desk Mat line to 3 makes three items", async ({
    request,
  }) => {
    // Arrange
    const added = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    const addedBody = await added.json();
    const itemId = addedBody.cart.lines[0].itemId;

    // Act
    const response = await request.patch(`/api/v1/cart/items/${itemId}`, {
      data: { quantity: 3 },
    });

    // Assert
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.cart.itemCount).toBe(3);
  });

  test("removing the Desk Mat line empties the cart", async ({ request }) => {
    // Arrange
    const added = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    const addedBody = await added.json();
    const itemId = addedBody.cart.lines[0].itemId;

    // Act
    const response = await request.delete(`/api/v1/cart/items/${itemId}`);

    // Assert
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.cart.itemCount).toBe(0);
  });
});
