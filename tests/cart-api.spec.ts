import { test, expect } from "@playwright/test";

// The shape every answer of the cart API has
const cartShape = {
  lines: expect.any(Array),
  itemCount: expect.any(Number),
  price: {
    subtotalCents: expect.any(Number),
    discountCents: expect.any(Number),
    deliveryCents: expect.any(Number),
    totalCents: expect.any(Number),
  },
};

test.describe("the cart API", () => {
  test("adding Desk Mat puts one item in the cart", async ({ request }) => {
    // Act
    const response = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });

    // Assert
    expect(response.status()).toBe(201);
    expect(response.headers()["content-type"]).toBe("application/json");
    const body = await response.json();
    expect(body.cart).toMatchObject(cartShape);
    expect(body.cart.lines).toMatchObject([
      { productId: 11, productName: "Desk Mat", quantity: 1 },
    ]);
    expect(body.cart.itemCount).toBe(1);

    // Clean up
    const itemId = body.cart.lines[0].itemId;
    const removed = await request.delete(`/api/v1/cart/items/${itemId}`);
    expect(removed.status()).toBe(200);
  });

  test("changing the Desk Mat line to 3 makes three items", async ({
    request,
  }) => {
    // Arrange
    const added = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(added.status()).toBe(201);
    const addedBody = await added.json();
    const itemId = addedBody.cart.lines[0].itemId;

    // Act
    const response = await request.patch(`/api/v1/cart/items/${itemId}`, {
      data: { quantity: 3 },
    });

    // Assert
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.cart).toMatchObject(cartShape);
    expect(body.cart.itemCount).toBe(3);

    // Clean up
    const removed = await request.delete(`/api/v1/cart/items/${itemId}`);
    expect(removed.status()).toBe(200);
  });

  test("removing the Desk Mat line empties the cart", async ({ request }) => {
    // Arrange
    const added = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(added.status()).toBe(201);
    const addedBody = await added.json();
    const itemId = addedBody.cart.lines[0].itemId;

    // Act
    const response = await request.delete(`/api/v1/cart/items/${itemId}`);

    // Assert
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.cart).toMatchObject(cartShape);
    expect(body.cart.itemCount).toBe(0);
  });

  test("a product out of stock is refused", async ({ request }) => {
    // Act
    const response = await request.post("/api/v1/cart/items", {
      data: { productId: 21, quantity: 1 },
    });

    // Assert
    expect(response.status()).toBe(409);
    const body = await response.json();
    expect(body.error.code).toBe("out_of_stock");
    const cart = await request.get("/api/v1/cart");
    expect(cart.status()).toBe(200);
    const cartBody = await cart.json();
    expect(cartBody.cart.itemCount).toBe(0);
  });
});
