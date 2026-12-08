import { test as base, type BrowserContext } from "@playwright/test";
import { cancelOpenOrders } from "../helpers/customers.ts";
import { Actor } from "../screenplay/actor.ts";

// actorCalled("Ana") gives each actor a browser of their own: a new
// context, with its own cookies, so two actors are two customers
export const test = base.extend<{
  actorCalled: (name: string) => Promise<Actor>;
}>({
  actorCalled: async ({ browser }, use) => {
    const contexts: BrowserContext[] = [];

    await use(async (name) => {
      const context = await browser.newContext();
      contexts.push(context);
      return new Actor(name, await context.newPage());
    });

    // Teardown: cancel what each signed-in actor left open, then close
    // every actor's browser
    for (const context of contexts) {
      const orders = await context.request.get("/api/v1/orders");
      if (orders.ok()) {
        await cancelOpenOrders(context.request);
      }
      await context.close();
    }
  },
});

export { expect } from "@playwright/test";
