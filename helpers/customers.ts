import {
  test,
  type APIRequestContext,
  type WorkerInfo,
} from "@playwright/test";
import { AccountsApi } from "../api/accounts-api.ts";
import { CartApi, readCart } from "../api/cart-api.ts";
import { expect } from "../api/expect.ts";
import { OrdersApi, readOrders } from "../api/orders-api.ts";
import { runsOnCi, settings } from "../config/settings.ts";
import { anOrder } from "../domain/checkout.ts";
import { type Product } from "../domain/products.ts";
import {
  hasAccountPool,
  workerAccount,
  type PoolAccount,
  type Role,
} from "./account-pool.ts";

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

// A shop with no accounts, such as the services, can neither sign a
// customer up nor sign one in. A test that needs a customer is skipped
// there with the reason, not left to fail on the sign-in (lesson 2.5.10).
export function skipWithoutAccounts() {
  test.skip(
    settings.SHOPLAB_ACCOUNTS === "none",
    "needs a customer; this shop has no accounts",
  );
}

// A new invented customer, with an email no other test has used. Every
// test that signs up starts here, so on CI it is skipped here too.
export function newCustomer() {
  skipWithoutAccounts();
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

// Signs in to an account that is already on the shop
export async function signInTo(
  request: APIRequestContext,
  account: PoolAccount,
) {
  await test.step(`sign in to ${account.email}`, async () => {
    const response = await new AccountsApi(request).signIn(
      account.email,
      account.password,
    );
    if (response.status() === 401) {
      throw new Error(
        `${account.email} cannot sign in: the pool has no such account. ` +
          `Make the missing ones: npm run seed-accounts -- <workers>`,
      );
    }
    await expect(response).toHaveStatus(200);
  });
}

// A customer no other test uses while this test runs, signed in on the
// request: this worker's account for the role when there is a pool,
// and a new invented customer when there is none
export async function signInOwnCustomer(
  request: APIRequestContext,
  role: Role,
): Promise<PoolAccount> {
  skipWithoutAccounts();
  if (!hasAccountPool) {
    const email = await signUpCustomer(request);
    return { email, password: customerPassword };
  }
  const { parallelIndex, config } = test.info();
  const account = workerAccount(parallelIndex, role, config.shard?.current);
  await signInTo(request, account);
  return account;
}

// Leaves the signed-in customer's cart empty. An order takes every
// line out of the cart at once, whatever the test left there, so what
// is left is placed as an order here, and cancelOpenOrders cancels it.
export async function placeWhatIsLeftInTheCart(request: APIRequestContext) {
  await test.step("place what the test left in the cart", async () => {
    const response = await new CartApi(request).read();
    await expect(response).toHaveStatus(200);
    if ((await readCart(response)).lines.length > 0) {
      const placed = await new OrdersApi(request).place(anOrder().build());
      await expect(placed).toHaveStatus(201);
    }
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

// Signs the worker's kept-cart account in, once per worker process. A
// worker fixture runs outside any one test, so it reads the worker's
// number from workerInfo, not from test.info() (lesson 2.7.5)
export async function signInKeptCartAccount(
  request: APIRequestContext,
  workerInfo: WorkerInfo,
) {
  const account = workerAccount(
    workerInfo.parallelIndex,
    "kept-cart",
    workerInfo.config.shard?.current,
  );
  await signInTo(request, account);
}

// Makes sure the signed-in cart holds one of the product and nothing
// else. On a cart that already does, it only reads it: the usual case,
// since every test that uses the kept cart leaves it as it was.
export async function fillTheKeptCart(
  request: APIRequestContext,
  product: Product,
) {
  await test.step(`keep one ${product.name} in the cart`, async () => {
    const response = await new CartApi(request).read();
    await expect(response).toHaveStatus(200);
    const { lines } = await readCart(response);
    const ready =
      lines.length === 1 &&
      lines[0].productId === product.id &&
      lines[0].quantity === 1;
    if (ready) return;
    await placeWhatIsLeftInTheCart(request);
    await cancelOpenOrders(request);
    const added = await new CartApi(request).add(product.id, 1);
    await expect(added).toHaveStatus(201);
  });
}
