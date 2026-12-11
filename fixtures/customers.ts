import { test as base, type APIRequestContext } from "@playwright/test";
import { CartApi, readCart } from "../api/cart-api.ts";
import { settings } from "../config/settings.ts";
import { deskMat } from "../domain/products.ts";
import { hasAccountPool } from "../helpers/account-pool.ts";
import {
  cancelOpenOrders,
  fillTheKeptCart,
  placeWhatIsLeftInTheCart,
  signInKeptCartAccount,
  signInOwnCustomer,
  skipWithoutAccounts,
} from "../helpers/customers.ts";

// The test's own customer, signed in: their email and password, and
// the request that is signed in as them
export type Customer = {
  email: string;
  password: string;
  request: APIRequestContext;
};

// The worker's kept cart: a request signed in to an account whose cart
// holds one Desk Mat, and that product's name, as the pages show it
export type KeptCart = {
  request: APIRequestContext;
  product: string;
};

// What a signed-in request saved: its cookies, the session among them
export type SavedState = Awaited<
  ReturnType<APIRequestContext["storageState"]>
>;

// One file of the shop's fixtures: a customer of each test's own, and a
// cart each worker keeps for the tests that only try to check it out
type CustomerFixtures = {
  customerRequest: APIRequestContext;
  customer: Customer;
  keptCartRequest: APIRequestContext;
  keptCart: KeptCart;
};

type WorkerFixtures = {
  keptCartState: SavedState | null;
};

export const test = base.extend<CustomerFixtures, WorkerFixtures>({
  // The request the customer signs up on, and stays signed in on: the
  // test's own, with no browser. fixtures/shop.ts swaps in the page's.
  customerRequest: async ({ request }, use) => {
    await use(request);
  },

  customer: async ({ customerRequest }, use) => {
    // Setup: this worker's customer from the pool, or a new invented
    // customer when there is no pool
    const account = await signInOwnCustomer(customerRequest, "customer");

    // Clean before, not after: an earlier test, or a run that stopped
    // half-way, may have left a cart line or an open order here. A
    // teardown never runs when its worker is killed, so each test
    // starts from a clean account (lesson 2.4.4)
    await placeWhatIsLeftInTheCart(customerRequest);
    await cancelOpenOrders(customerRequest);

    await use({ ...account, request: customerRequest });
  },

  // Once per worker process, not once per test: sign in to the worker's
  // kept-cart account and make sure its cart holds one Desk Mat. The
  // tests only read that cart, so the next test, and the next run, find
  // it ready (lesson 2.7.5)
  keptCartState: [
    async ({ playwright }, use, workerInfo) => {
      if (settings.SHOPLAB_ACCOUNTS === "none" || !hasAccountPool) {
        await use(null);
        return;
      }
      const request = await playwright.request.newContext({
        baseURL: settings.SHOPLAB_URL,
      });
      await signInKeptCartAccount(request, workerInfo);
      await fillTheKeptCart(request, deskMat);
      const state = await request.storageState();
      await request.dispose();
      await use(state);
    },
    { scope: "worker" },
  ],

  // A request of the test's own that starts with the kept cart's
  // cookies, so it needs no sign-in. fixtures/shop.ts gives them to the
  // page instead.
  keptCartRequest: async ({ playwright, keptCartState }, use) => {
    const request = await playwright.request.newContext({
      baseURL: settings.SHOPLAB_URL,
      storageState: keptCartState ?? undefined,
    });
    await use(request);
    await request.dispose();
  },

  keptCart: async ({ keptCartState, keptCartRequest }, use) => {
    skipWithoutAccounts();
    test.skip(
      keptCartState === null,
      "needs an account pool: the kept cart is a pool account",
    );
    await use({ request: keptCartRequest, product: deskMat.name });

    // The next test of this worker reuses the cart, so it must still
    // hold one Desk Mat. A test that changed it goes red here, not the
    // test after it, which may even stay green on an empty cart.
    const cart = await readCart(await new CartApi(keptCartRequest).read());
    const holds = cart.lines
      .map((line) => `${line.quantity} × ${line.productName}`)
      .join(", ");
    if (holds !== `1 × ${deskMat.name}`) {
      throw new Error(
        `The kept cart changed while this test ran: it holds ` +
          `${holds || "nothing"}, not 1 × ${deskMat.name}. A test that ` +
          `changes a cart takes the customer fixture.`,
      );
    }
  },
});

export { expect } from "../api/expect.ts";
