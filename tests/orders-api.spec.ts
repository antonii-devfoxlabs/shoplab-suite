import {
  test as base,
  expect,
  type APIRequestContext,
} from "@playwright/test";

// The password of every customer this file signs up. A test that
// signs in again reads it from here, so the copies always stay the same.
const customerPassword = "practice-only";

// Signs up a new invented customer. The shop signs them in at once.
async function signUpCustomer(request: APIRequestContext) {
  const email = `ana.${crypto.randomUUID()}@example.com`;
  const response = await request.post("/api/v1/auth/sign-up", {
    data: {
      firstName: "Ana",
      lastName: "Lopez",
      email,
      password: customerPassword,
    },
  });
  expect(response.status()).toBe(201);
  return email;
}

// What the checkout form sends for an order
type CheckoutDetails = {
  deliveryMethod: string;
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  postcode: string;
  idempotencyKey: string;
};

// Valid, invented checkout details, with a new idempotency key on every
// call. A test passes only the fields it is about.
function checkoutDetails(
  changes: Partial<CheckoutDetails> = {},
): CheckoutDetails {
  return {
    deliveryMethod: "courier",
    fullName: "Ana Lopez",
    phone: "+44 20 7946 0000",
    addressLine: "1 Test Street",
    city: "London",
    postcode: "SW1A1AA",
    idempotencyKey: `order-${crypto.randomUUID()}`,
    ...changes,
  };
}

// Places an order for what is in the cart, with the details given
async function placeOrder(
  request: APIRequestContext,
  details: CheckoutDetails,
) {
  const response = await request.post("/api/v1/orders", { data: details });
  return response;
}

// A new customer, signed in: their email, and the request that is
// signed in as them
type Customer = { email: string; request: APIRequestContext };

const test = base.extend<{ customer: Customer }>({
  customer: async ({ request }, use) => {
    // Setup: a new customer, signed in, with no orders
    const email = await signUpCustomer(request);

    // The test runs here
    await use({ email, request });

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
  },
});

test.describe("the orders API", () => {
  test("a new customer has no orders yet", async ({ customer }) => {
    // Act
    const response = await customer.request.get("/api/v1/orders");

    // Assert
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.orders).toEqual([]);
  });

  test("a customer who signs in again can read the orders", async ({
    customer,
  }) => {
    // Arrange
    await customer.request.post("/api/v1/auth/sign-out");

    // Act
    const signIn = await customer.request.post("/api/v1/auth/sign-in", {
      data: { email: customer.email, password: customerPassword },
    });

    // Assert
    expect(signIn.status()).toBe(200);
    const response = await customer.request.get("/api/v1/orders");
    expect(response.status()).toBe(200);
  });

  test("a placed order can be read back", async ({ customer }) => {
    // Arrange
    const added = await customer.request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(added.status()).toBe(201);

    // Act
    const placed = await placeOrder(customer.request, checkoutDetails());

    // Assert
    expect(placed.status()).toBe(201);
    const placedBody = await placed.json();
    const orderId = placedBody.order.id;
    const read = await customer.request.get(`/api/v1/orders/${orderId}`);
    expect(read.status()).toBe(200);
    const readBody = await read.json();
    expect(readBody.order).toMatchObject({
      id: orderId,
      status: "processing",
      lines: [{ productName: "Desk Mat", quantity: 1 }],
    });
  });

  test("cancelling a new order marks it cancelled", async ({ customer }) => {
    // Arrange
    const added = await customer.request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(added.status()).toBe(201);
    const placed = await placeOrder(customer.request, checkoutDetails());
    expect(placed.status()).toBe(201);
    const placedBody = await placed.json();
    const orderId = placedBody.order.id;

    // Act
    const response = await customer.request.post(
      `/api/v1/orders/${orderId}/cancel`,
    );

    // Assert
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.order).toMatchObject({
      status: "cancelled",
      canCancel: false,
    });
    const read = await customer.request.get(`/api/v1/orders/${orderId}`);
    expect(read.status()).toBe(200);
    const readBody = await read.json();
    expect(readBody.order.status).toBe("cancelled");
  });
});

// The phone rule of SL-7: 7 to 15 digits; spaces and + ( ) - are
// allowed. One value from each class, and the values at its edges.
const acceptedPhones = [
  { phone: "1234567", why: "7 digits, the fewest" },
  { phone: "123456789012345", why: "15 digits, the most" },
  { phone: "+44 20 7946 0000", why: "spaces and a plus sign" },
];

const refusedPhones = [
  { phone: "123456", why: "6 digits, one too few" },
  { phone: "1234567890123456", why: "16 digits, one too many" },
  { phone: "020.7946.0000", why: "a dot, which is not allowed" },
  { phone: "", why: "an empty phone" },
];

test.describe("the phone rule at checkout", () => {
  for (const phoneCase of acceptedPhones) {
    test(`accepts ${phoneCase.why}: "${phoneCase.phone}"`, async ({
      customer,
    }) => {
      // Arrange
      const added = await customer.request.post("/api/v1/cart/items", {
        data: { productId: 11, quantity: 1 },
      });
      expect(added.status()).toBe(201);

      // Act
      const placed = await placeOrder(
        customer.request,
        checkoutDetails({ phone: phoneCase.phone }),
      );

      // Assert
      expect(placed.status()).toBe(201);
      const placedBody = await placed.json();
      expect(placedBody.order.phone).toBe(phoneCase.phone);
    });
  }

  for (const phoneCase of refusedPhones) {
    test(`refuses ${phoneCase.why}: "${phoneCase.phone}"`, async ({
      customer,
    }) => {
      // Arrange
      const added = await customer.request.post("/api/v1/cart/items", {
        data: { productId: 11, quantity: 1 },
      });
      expect(added.status()).toBe(201);
      const addedBody = await added.json();
      const itemId = addedBody.cart.lines[0].itemId;

      // Act
      const placed = await placeOrder(
        customer.request,
        checkoutDetails({ phone: phoneCase.phone }),
      );

      // Assert
      expect(placed.status()).toBe(400);
      const body = await placed.json();
      expect(body.error.code).toBe("validation_failed");
      expect(body.error.fields).toEqual({ phone: expect.any(String) });
      const orders = await customer.request.get("/api/v1/orders");
      expect(orders.status()).toBe(200);
      const ordersBody = await orders.json();
      expect(ordersBody.orders).toEqual([]);

      // Clean up
      const removed = await customer.request.delete(
        `/api/v1/cart/items/${itemId}`,
      );
      expect(removed.status()).toBe(200);
    });
  }
});

test.describe("what the orders API refuses", () => {
  test("another customer cannot cancel the order", async ({ request }) => {
    // Arrange: Ana places an order, then a second customer signs up
    const email = await signUpCustomer(request);
    const added = await request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(added.status()).toBe(201);
    const placed = await placeOrder(request, checkoutDetails());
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
      data: { email, password: customerPassword },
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
