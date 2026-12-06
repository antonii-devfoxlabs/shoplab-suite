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
// and the phone number given
async function placeOrder(request: APIRequestContext, phone: string) {
  const response = await request.post("/api/v1/orders", {
    data: {
      deliveryMethod: "courier",
      fullName: "Ana Lopez",
      phone,
      addressLine: "1 Test Street",
      city: "London",
      postcode: "SW1A1AA",
      idempotencyKey: `order-${Date.now()}`,
    },
  });
  return response;
}

test.describe("the orders API", () => {
  // The email of this test's customer, set by the setup
  let email: string;

  test.beforeEach(async ({ request }) => {
    // Setup: a new customer, signed in, with no orders
    email = await signUpCustomer(request);
  });

  test.afterEach(async ({ request }) => {
    // Teardown: cancel every order the test left open
    const response = await request.get("/api/v1/orders");
    expect(response.status()).toBe(200);
    const body = await response.json();
    for (const order of body.orders) {
      if (order.canCancel) {
        const cancelled = await request.post(
          `/api/v1/orders/${order.id}/cancel`,
        );
        expect(cancelled.status()).toBe(200);
      }
    }
  });

  test("a new customer has no orders yet", async ({ request }) => {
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
    const added = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(added.status()).toBe(201);

    // Act
    const placed = await placeOrder(request, "+44 20 7946 0000");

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
  });

  test("cancelling a new order marks it cancelled", async ({ request }) => {
    // Arrange
    const added = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(added.status()).toBe(201);
    const placed = await placeOrder(request, "+44 20 7946 0000");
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

test.describe("what the orders API refuses", () => {
  test("a phone with 6 digits is refused, and no order is placed", async ({
    request,
  }) => {
    // Arrange
    await signUpCustomer(request);
    const added = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(added.status()).toBe(201);
    const addedBody = await added.json();
    const itemId = addedBody.cart.lines[0].itemId;

    // Act
    const placed = await placeOrder(request, "123456");

    // Assert
    expect(placed.status()).toBe(400);
    const body = await placed.json();
    expect(body.error.code).toBe("validation_failed");
    expect(body.error.fields).toEqual({ phone: expect.any(String) });
    const orders = await request.get("/api/v1/orders");
    expect(orders.status()).toBe(200);
    const ordersBody = await orders.json();
    expect(ordersBody.orders).toEqual([]);

    // Clean up
    const removed = await request.delete(`/api/v1/cart/items/${itemId}`);
    expect(removed.status()).toBe(200);
  });

  test("a phone with 7 digits is accepted", async ({ request }) => {
    // Arrange
    await signUpCustomer(request);
    const added = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(added.status()).toBe(201);

    // Act
    const placed = await placeOrder(request, "1234567");

    // Assert
    expect(placed.status()).toBe(201);
    const placedBody = await placed.json();
    expect(placedBody.order.phone).toBe("1234567");

    // Clean up
    const orderId = placedBody.order.id;
    const cancelled = await request.post(`/api/v1/orders/${orderId}/cancel`);
    expect(cancelled.status()).toBe(200);
  });

  test("another customer cannot cancel the order", async ({ request }) => {
    // Arrange: Ana places an order, then a second customer signs up
    const email = await signUpCustomer(request);
    const added = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(added.status()).toBe(201);
    const placed = await placeOrder(request, "+44 20 7946 0000");
    expect(placed.status()).toBe(201);
    const placedBody = await placed.json();
    const orderId = placedBody.order.id;
    await signUpCustomer(request);

    // Act
    const response = await request.post(`/api/v1/orders/${orderId}/cancel`);

    // Assert
    expect(response.status()).toBe(404);
    const body = await response.json();
    expect(body.error.code).toBe("not_found");
    const signIn = await request.post("/api/v1/auth/sign-in", {
      data: { email, password: "practice-only" },
    });
    expect(signIn.status()).toBe(200);
    const read = await request.get(`/api/v1/orders/${orderId}`);
    expect(read.status()).toBe(200);
    const readBody = await read.json();
    expect(readBody.order.status).toBe("processing");

    // Clean up
    const cancelled = await request.post(`/api/v1/orders/${orderId}/cancel`);
    expect(cancelled.status()).toBe(200);
  });
});
