import { settings } from "../config/settings.ts";

// The account pool: customer accounts signed up once, through the API,
// by the run's seed step (tests/seed.setup.ts) or npm run seed-accounts. Each worker of a run signs in to accounts
// of its own, so two tests that run at the same time never share one,
// and a run on CI signs nobody up (lesson 2.4.3).

// What an account is for in a test. A worker has one of each.
export type Role = "customer" | "second-customer";
export const roles: Role[] = ["customer", "second-customer"];

export type PoolAccount = { email: string; password: string };

// True when the settings name a pool: then a test's own customer comes
// from it, not from a sign-up
export const hasAccountPool = Boolean(settings.SHOPLAB_ACCOUNT_POOL);

function poolAccount(name: string): PoolAccount {
  const pool = settings.SHOPLAB_ACCOUNT_POOL;
  const password = settings.SHOPLAB_ACCOUNT_POOL_PASSWORD;
  if (!pool || !password) {
    throw new Error(
      "Set both SHOPLAB_ACCOUNT_POOL and SHOPLAB_ACCOUNT_POOL_PASSWORD",
    );
  }
  // The pool's name starts every email: it keeps your accounts apart
  // from every other pool on the same shop
  return { email: `${pool}.${name}@example.com`, password };
}

// The account of one role that belongs to one worker. workerNumber is
// the worker's parallelIndex: from 0 up to the number of workers minus 1.
export function workerAccount(workerNumber: number, role: Role) {
  return poolAccount(`worker-${workerNumber}.${role}`);
}

// The shared customer's account: one for the whole run, only read
export function sharedAccount() {
  return poolAccount("shared");
}

// Every account of a pool for this many workers: the shared account
// first, then one account of each role for each worker
export function poolAccounts(workers: number): PoolAccount[] {
  const accounts = [sharedAccount()];
  for (let workerNumber = 0; workerNumber < workers; workerNumber++) {
    for (const role of roles) {
      accounts.push(workerAccount(workerNumber, role));
    }
  }
  return accounts;
}
