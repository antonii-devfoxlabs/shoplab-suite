import { request } from "@playwright/test";
import { settings } from "../config/settings.ts";
import { seedAccountPool } from "../helpers/seed-pool.ts";

// Signs up the account pool by hand, through the shop's API: the shared
// account, and one account per role for each worker. A local run seeds
// its own pool (tests/seed.setup.ts); this is for a pool that CI uses,
// run once from your computer: npm run seed-accounts -- <workers>
// For a CI that runs the suite in shards, name the shards too:
// npm run seed-accounts -- <workers> <shards> (lesson 2.7.3)
const workers = Number(process.argv[2] ?? "2");
const shards = Number(process.argv[3] ?? "0");

const shop = await request.newContext({ baseURL: settings.SHOPLAB_URL });
// No shards: the one pool of an unsharded run. Shards: one per shard
const shardNumbers = shards
  ? Array.from({ length: shards }, (_, i) => i + 1)
  : [undefined];
for (const shard of shardNumbers) {
  for (const account of await seedAccountPool(shop, workers, shard)) {
    const what = account.signedUp ? "signed up" : "already there";
    console.log(`${what}: ${account.email}`);
  }
}
await shop.dispose();
