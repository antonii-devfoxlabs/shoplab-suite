import { test as base } from "@playwright/test";
import { settings } from "../config/settings.ts";
import { newSeed, randomFrom, type Random } from "../helpers/random.ts";

// A test that wants random data takes this fixture, and every random
// number it uses comes from it. Its seed is attached to the test, so a
// red run prints it, and SHOPLAB_SEED=<that seed> makes the same
// numbers again (lesson 2.5.4).
export const test = base.extend<{ random: Random }>({
  // Playwright reads the fixtures a fixture needs from its first
  // argument, so one that needs none takes an empty {}
  // oxlint-disable-next-line no-empty-pattern
  random: async ({}, use, testInfo) => {
    const seed = settings.SHOPLAB_SEED ?? newSeed();
    await testInfo.attach("seed", { body: String(seed) });
    await use(randomFrom(seed));
  },
});
