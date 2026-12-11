import { type APIRequestContext } from "@playwright/test";
import { AccountsApi } from "../api/accounts-api.ts";
import { poolAccounts } from "./account-pool.ts";

// What the seed did with one account of the pool
export type SeededAccount = { email: string; signedUp: boolean };

// Makes the pool for this many workers of one shard (none when the run
// is not sharded), through the shop's API. It
// signs up only the accounts that are missing, so running it again
// signs nobody up and costs one sign-in per account.
export async function seedAccountPool(
  request: APIRequestContext,
  workers: number,
  shard?: number,
): Promise<SeededAccount[]> {
  const accountsApi = new AccountsApi(request);
  const seeded: SeededAccount[] = [];
  for (const account of poolAccounts(workers, shard)) {
    const signIn = await accountsApi.signIn(account.email, account.password);
    const signedUp = signIn.status() !== 200;
    if (signedUp) {
      // Every account of the pool is Ana Lopez, with no orders
      const signUp = await accountsApi.signUp({
        firstName: "Ana",
        lastName: "Lopez",
        ...account,
      });
      if (signUp.status() !== 201) {
        throw new Error(
          `${account.email}: sign-up answered ${signUp.status()}, ` +
            (await signUp.text()),
        );
      }
    }
    await accountsApi.signOut();
    seeded.push({ email: account.email, signedUp });
  }
  return seeded;
}
