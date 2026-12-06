import { test, expect, type APIRequestContext } from "@playwright/test";

// Signs up a new invented customer. The shop signs them in at once.
async function signUpCustomer(request: APIRequestContext) {
  const email = `ana.${Date.now()}@example.com`;
  const response = await request.post("/api/v1/auth/sign-up", {
    data: {
      firstName: "Ana",
      lastName: "Lopez",
      email,
      password: "practice-only",
    },
  });
  expect(response.status()).toBe(201);
  return email;
}

// Places an order for what is in the cart, with invented details
async function placeOrder(request: APIRequestContext) {
  const response = await request.post("/api/v1/orders", {
    data: {
      deliveryMethod: "courier",
      fullName: "Ana Lopez",
      phone: "+44 20 7946 0000",
      addressLine: "1 Test Street",
      city: "London",
      postcode: "SW1A1AA",
      idempotencyKey: `order-${Date.now()}`,
    },
  });
  return response;
}

test.describe("the orders API", () => {
  test("a new customer has no orders yet", async ({ request }) => {
    // Arrange
    await signUpCustomer(request);

    // Act
    const response = await request.get("/api/v1/orders");

    // Assert
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.orders).toEqual([]);
  });

  test("a customer who signs in again can read the orders", async ({
    request,
  }) => {
    // Arrange
    const email = await signUpCustomer(request);
    await request.post("/api/v1/auth/sign-out");

    // Act
    const signIn = await request.post("/api/v1/auth/sign-in", {
      data: { email, password: "practice-only" },
    });

    // Assert
    expect(signIn.status()).toBe(200);
    const response = await request.get("/api/v1/orders");
    expect(response.status()).toBe(200);
  });

  test("a placed order can be read back", async ({ request }) => {
    // Arrange
    await signUpCustomer(request);
    const added = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(added.status()).toBe(201);

    // Act
    const placed = await placeOrder(request);

    // Assert
    expect(placed.status()).toBe(201);
    const placedBody = await placed.json();
    const orderId = placedBody.order.id;
    const read = await request.get(`/api/v1/orders/${orderId}`);
    expect(read.status()).toBe(200);
    const readBody = await read.json();
    expect(readBody.order).toMatchObject({
      id: orderId,
      status: "processing",
      lines: [{ productName: "Desk Mat", quantity: 1 }],
    });

    // Clean up
    const cancelled = await request.post(`/api/v1/orders/${orderId}/cancel`);
    expect(cancelled.status()).toBe(200);
  });

  test("cancelling a new order marks it cancelled", async ({ request }) => {
    // Arrange
    await signUpCustomer(request);
    const added = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(added.status()).toBe(201);
    const placed = await placeOrder(request);
    expect(placed.status()).toBe(201);
    const placedBody = await placed.json();
    const orderId = placedBody.order.id;

    // Act
    const response = await request.post(`/api/v1/orders/${orderId}/cancel`);

    // Assert
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.order).toMatchObject({
      status: "cancelled",
      canCancel: false,
    });
    const read = await request.get(`/api/v1/orders/${orderId}`);
    expect(read.status()).toBe(200);
    const readBody = await read.json();
    expect(readBody.order.status).toBe("cancelled");
  });
});
