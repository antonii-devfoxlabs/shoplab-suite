import { test, expect, type APIRequestContext } from "@playwright/test";

// The password of every customer the suite signs up. A test that signs
// in again reads it from here, so the copies always stay the same.
export const customerPassword = "practice-only";

// A CI server signs nobody up unless its repository says it may. It
// runs on every push, and each run would leave a new customer on a shop
// other learners share (lesson 10.2).
export function skipSignUpOnCiUnlessAllowed() {
  test.skip(
    Boolean(process.env.CI) && process.env.SHOPLAB_ALLOW_SIGN_UP !== "yes",
    "signs up a customer; on CI only when SHOPLAB_ALLOW_SIGN_UP is yes",
  );
}

// A new invented customer, with an email no other test has used. Every
// test that signs up starts here, so on CI it is skipped here too.
export function newCustomer(firstName = "Ana") {
  skipSignUpOnCiUnlessAllowed();
  return {
    firstName,
    lastName: "Lopez",
    email: `${firstName.toLowerCase()}.${crypto.randomUUID()}@example.com`,
    password: customerPassword,
  };
}

// Signs up a new invented customer through the API. The shop signs them
// in at once, on the request that sent the sign-up.
export async function signUpCustomer(
  request: APIRequestContext,
  firstName = "Ana",
) {
  const customer = newCustomer(firstName);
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
