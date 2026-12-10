import { request } from "@playwright/test";
import { AccountsApi } from "../api/accounts-api.ts";
import { settings } from "../config/settings.ts";
import {
  roles,
  sharedAccount,
  workerAccount,
  type PoolAccount,
} from "../helpers/account-pool.ts";

// Signs up the account pool, through the shop's API: the shared account,
// and one account per role for each worker. Run it once from your
// computer, never on CI: npm run seed-accounts -- <workers>. It signs
// up only the accounts that are missing, so running it again is safe.
const workers = Number(process.argv[2] ?? "2");

const accounts: PoolAccount[] = [sharedAccount()];
for (let workerNumber = 0; workerNumber < workers; workerNumber++) {
  for (const role of roles) {
    accounts.push(workerAccount(workerNumber, role));
  }
}

const shop = await request.newContext({ baseURL: settings.SHOPLAB_URL });
const accountsApi = new AccountsApi(shop);
for (const account of accounts) {
  const signIn = await accountsApi.signIn(account.email, account.password);
  if (signIn.status() === 200) {
    console.log(`already there: ${account.email}`);
  } else {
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
    console.log(`signed up: ${account.email}`);
  }
  await accountsApi.signOut();
}
await shop.dispose();
