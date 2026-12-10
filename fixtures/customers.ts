import { test as base, type APIRequestContext } from "@playwright/test";
import {
  cancelOpenOrders,
  placeWhatIsLeftInTheCart,
  signInOwnCustomer,
} from "../helpers/customers.ts";

// The test's own customer, signed in: their email and password, and
// the request that is signed in as them
export type Customer = {
  email: string;
  password: string;
  request: APIRequestContext;
};

// One file of the shop's fixtures: a customer of each test's own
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
    // Setup: this worker's customer from the pool, or a new invented
    // customer when there is no pool
    const account = await signInOwnCustomer(customerRequest, "customer");

    await use({ ...account, request: customerRequest });

    // Teardown: the worker's next test gets this account again, so
    // leave it with an empty cart and no open orders
    await placeWhatIsLeftInTheCart(customerRequest);
    await cancelOpenOrders(customerRequest);
  },
});

export { expect } from "../api/expect.ts";
