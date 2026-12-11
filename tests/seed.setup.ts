import { test as setup } from "@playwright/test";
import { settings } from "../config/settings.ts";
import { hasAccountPool } from "../helpers/account-pool.ts";
import { skipSignUpOnCiUnlessAllowed } from "../helpers/customers.ts";
import { seedAccountPool } from "../helpers/seed-pool.ts";

// The run makes its own account pool before any test starts, through the
// API, for as many workers as it starts. So a run with more workers
// than last time finds an account for each one (lesson 2.4.9).
setup("seed the account pool for this run's workers", async ({ request }) => {
  setup.skip(!hasAccountPool, "no account pool in the settings");
  setup.skip(
    settings.SHOPLAB_ACCOUNTS === "none",
    "this shop has no accounts",
  );
  // CI signs nobody up unless its repository allows it: there the pool
  // is seeded once, by hand, with npm run seed-accounts
  skipSignUpOnCiUnlessAllowed();

  // A shard seeds the accounts of its own workers (lesson 2.7.3)
  const { workers, shard } = setup.info().config;
  const seeded = await seedAccountPool(request, workers, shard?.current);
  const signedUp = seeded.filter((account) => account.signedUp).length;
  setup.info().annotations.push({
    type: "seeded",
    description:
      `${seeded.length} accounts for ${workers} workers, ` +
      `${signedUp} of them signed up now`,
  });
});
