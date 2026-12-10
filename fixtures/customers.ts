import { test as base, type APIRequestContext } from "@playwright/test";
import { cancelOpenOrders, signUpCustomer } from "../helpers/customers.ts";

// A new customer, signed in: their email, and the request that is
// signed in as them
export type Customer = { email: string; request: APIRequestContext };

// One file of the shop's fixtures: a new customer for each test
type CustomerFixtures = {
  customerRequest: APIRequestContext;
  customer: Customer;
};

export const test = base.extend<CustomerFixtures>({
  // The request the customer signs up on, and stays signed in on: the
  // test's own, with no browser. fixtures/shop.ts swaps in the page's.
  customerRequest: async ({ request }, use) => {
    await use(request);
  },

  customer: async ({ customerRequest }, use) => {
    // Setup: a new invented customer, with no orders
    const email = await signUpCustomer(customerRequest);

    await use({ email, request: customerRequest });

    // Teardown: cancel every order the test left open
    await cancelOpenOrders(customerRequest);
  },
});

export { expect } from "../api/expect.ts";
