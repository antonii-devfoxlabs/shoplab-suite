import { request } from "@playwright/test";
import { settings } from "../config/settings.ts";
import { seedAccountPool } from "../helpers/seed-pool.ts";

// Signs up the account pool by hand, through the shop's API: the shared
// account, and one account per role for each worker. A local run seeds
// its own pool (tests/seed.setup.ts); this is for a pool that CI uses,
// run once from your computer: npm run seed-accounts -- <workers>
const workers = Number(process.argv[2] ?? "2");

const shop = await request.newContext({ baseURL: settings.SHOPLAB_URL });
for (const account of await seedAccountPool(shop, workers)) {
  const what = account.signedUp ? "signed up" : "already there";
  console.log(`${what}: ${account.email}`);
}
await shop.dispose();
