import { settings } from "../config/settings.ts";

// The account pool: accounts signed up once, through the API, by the
// run's seed step (tests/seed.setup.ts) or npm run seed-accounts. Each
// worker signs in to accounts of its own, so two tests that run at the
// same time never share one, and CI signs nobody up (lesson 2.4.3).

// What an account is for in a test. A worker has one of each. The
// kept-cart account's cart always holds one Desk Mat (lesson 2.7.5).
export type Role = "customer" | "second-customer" | "kept-cart";
export const roles: Role[] = ["customer", "second-customer", "kept-cart"];

export type PoolAccount = { email: string; password: string };

// True when the settings name a pool and give its password: then a
// test's own customer comes from it, not from a sign-up. A fork's pull
// request gets no secrets, so its run has the name but no password, and
// it runs without the pool, as a copy that names none (lesson 2.8.6)
export const hasAccountPool = Boolean(
  settings.SHOPLAB_ACCOUNT_POOL && settings.SHOPLAB_ACCOUNT_POOL_PASSWORD,
);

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
// Every shard numbers its workers from 0, so a sharded run puts the
// shard's number in the name too: two machines never share an account
// (lesson 2.7.3). shard is 1 for the first shard, undefined unsharded.
export function workerAccount(
  workerNumber: number,
  role: Role,
  shard?: number,
) {
  const worker = `worker-${workerNumber}`;
  const owner = shard ? `shard-${shard}.${worker}` : worker;
  return poolAccount(`${owner}.${role}`);
}

// The shared customer's account: one for the whole run, only read
export function sharedAccount() {
  return poolAccount("shared");
}

// Every account of a pool for this many workers: the shared account
// first, then one account of each role for each worker of the shard
export function poolAccounts(workers: number, shard?: number): PoolAccount[] {
  const accounts = [sharedAccount()];
  for (let workerNumber = 0; workerNumber < workers; workerNumber++) {
    for (const role of roles) {
      accounts.push(workerAccount(workerNumber, role, shard));
    }
  }
  return accounts;
}
