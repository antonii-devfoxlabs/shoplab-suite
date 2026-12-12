import { OrderRows } from "../database/order-rows.ts";
import { settings } from "../config/settings.ts";
import { test as eventsTest } from "./order-events.ts";

// A test that checks what the shop stored takes orderRows. It is the
// event fixtures' test with one more, so one test can check an order's
// event and its row (lesson 2.9.12). The connection closes after the
// test, green or red.
export const test = eventsTest.extend<{ orderRows: OrderRows }>({
  // oxlint-disable-next-line no-empty-pattern
  orderRows: async ({}, use) => {
    const rows = new OrderRows(settings.SHOPLAB_DATABASE_URL ?? "");
    await use(rows);
    await rows.close();
  },
});
