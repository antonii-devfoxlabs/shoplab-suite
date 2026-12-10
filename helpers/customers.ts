import { test, type APIRequestContext } from "@playwright/test";
import { AccountsApi } from "../api/accounts-api.ts";
import { expect } from "../api/expect.ts";
import { OrdersApi, readOrders } from "../api/orders-api.ts";
import { runsOnCi, settings } from "../config/settings.ts";

// The password of every customer the suite signs up. A test that signs
// in again reads it from here, so the copies always stay the same.
export const customerPassword = "practice-only";

// A CI server signs nobody up unless its repository says it may. It
// runs on every push, and each run would leave a new customer on a shop
// other learners share (lesson 10.2).
export function skipSignUpOnCiUnlessAllowed() {
  test.skip(
    runsOnCi && settings.SHOPLAB_ALLOW_SIGN_UP !== "yes",
    "signs up a customer; on CI only when SHOPLAB_ALLOW_SIGN_UP is yes",
  );
}

// A new invented customer, with an email no other test has used. Every
// test that signs up starts here, so on CI it is skipped here too.
export function newCustomer() {
  skipSignUpOnCiUnlessAllowed();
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
  return test.step("sign up a new invented customer", async () => {
    const customer = newCustomer();
    const response = await new AccountsApi(request).signUp(customer);
    await expect(response).toHaveStatus(201);
    return customer.email;
  });
}

// Cancels every order of the signed-in customer that can still be
// cancelled
export async function cancelOpenOrders(request: APIRequestContext) {
  await test.step("cancel the customer's open orders", async () => {
    const ordersApi = new OrdersApi(request);
    const response = await ordersApi.list();
    await expect(response).toHaveStatus(200);
    for (const order of await readOrders(response)) {
      if (order.canCancel) {
        const cancelled = await ordersApi.cancel(order.id);
        await expect(cancelled).toHaveStatus(200);
      }
    }
  });
}
