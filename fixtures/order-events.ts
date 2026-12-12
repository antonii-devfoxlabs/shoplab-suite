import { test as base } from "@playwright/test";
import {
  listenToOrderEvents,
  listenToOrderFeed,
  type Listener,
} from "../api/order-events.ts";
import { settings } from "../config/settings.ts";

// A test that checks the shop's order events takes one of these. The
// fixture starts listening before the test's first line, so no test can
// act before it listens, and it stops listening after the test, green
// or red (lesson 2.9.11).
export const test = base.extend<{
  orderFeed: Listener;
  orderEvents: Listener;
}>({
  // oxlint-disable-next-line no-empty-pattern
  orderFeed: async ({}, use) => {
    const feed = await listenToOrderFeed(
      settings.SHOPLAB_ORDER_FEED_URL ?? "",
    );
    await use(feed);
    await feed.close();
  },
  // oxlint-disable-next-line no-empty-pattern
  orderEvents: async ({}, use) => {
    const broker = await listenToOrderEvents(
      settings.SHOPLAB_EVENTS_URL ?? "",
    );
    await use(broker);
    await broker.close();
  },
});
