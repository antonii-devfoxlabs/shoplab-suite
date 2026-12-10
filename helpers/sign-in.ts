import { type APIRequestContext } from "@playwright/test";
import { AccountsApi } from "../api/accounts-api.ts";
import { expect } from "../api/expect.ts";
import { settings } from "../config/settings.ts";
import { hasAccountPool, sharedAccount } from "./account-pool.ts";
import { signInTo, signUpCustomer } from "./customers.ts";

// The ways to get the shared customer, who is signed in at the start
// of every signed-in test. Each way is one small object of the same
// shape. One function picks the way, once, from the settings; the code
// that uses it only calls signIn and never asks which way (lesson 2.3.4).
export type SignInWay = {
  // Which way it is, in a few words: the setup's title shows it
  name: string;
  // Signs the shared customer in, using this request
  signIn(request: APIRequestContext): Promise<void>;
};

// A shop with no accounts, such as the services: the tests run as a
// guest, so there is nobody to sign in
export const asAGuest: SignInWay = {
  name: "a guest",
  async signIn() {
    // Nothing to send: a guest has no account
  },
};

// An account that already exists on the shop. Its password comes from
// the settings, never from the code.
export function anAccount(
  email: string,
  password: string | undefined,
): SignInWay {
  return {
    name: "an account from the settings",
    async signIn(request) {
      if (!password) {
        throw new Error(
          "SHOPLAB_CUSTOMER_PASSWORD is empty; see .env.example",
        );
      }
      const signIn = await new AccountsApi(request).signIn(email, password);
      await expect(signIn).toHaveStatus(200);
    },
  };
}

// A new invented customer, Ana Lopez, with no orders. On CI it is
// skipped unless the repository allows sign-ups (helpers/customers.ts).
export const aNewCustomer: SignInWay = {
  name: "a new invented customer",
  async signIn(request) {
    await signUpCustomer(request);
  },
};

// The pool's shared account, signed up once by npm run seed-accounts:
// Ana Lopez, with no orders, like the new invented customer
export const thePoolsSharedAccount: SignInWay = {
  name: "the pool's shared account",
  async signIn(request) {
    await signInTo(request, sharedAccount());
  },
};

// The one place that picks the way, from the settings
export function chooseSignInWay(): SignInWay {
  if (settings.SHOPLAB_ACCOUNTS === "none") {
    return asAGuest;
  }
  const email = settings.SHOPLAB_CUSTOMER_EMAIL;
  if (email) {
    return anAccount(email, settings.SHOPLAB_CUSTOMER_PASSWORD);
  }
  if (hasAccountPool) {
    return thePoolsSharedAccount;
  }
  return aNewCustomer;
}
