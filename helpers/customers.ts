import { expect, type APIRequestContext } from "@playwright/test";

// The password of every customer the suite signs up. A test that signs
// in again reads it from here, so the copies always stay the same.
export const customerPassword = "practice-only";

// A new invented customer, with an email no other test has used
export function newCustomer() {
  return {
    firstName: "Ana",
    lastName: "Lopez",
    email: `ana.${crypto.randomUUID()}@example.com`,
    password: customerPassword,
  };
}

// Signs up a new invented customer through the API. The shop signs them
// in at once, on the request that sent the sign-up.
export async function signUpCustomer(request: APIRequestContext) {
  const customer = newCustomer();
  const response = await request.post("/api/v1/auth/sign-up", {
    data: customer,
  });
  expect(response.status()).toBe(201);
  return customer.email;
}

// Cancels every order of the signed-in customer that can still be
// cancelled
export async function cancelOpenOrders(request: APIRequestContext) {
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
}
