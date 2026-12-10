import { test, type APIRequestContext } from "@playwright/test";
import { OrdersApi, readOrders } from "../api/orders-api.ts";

// The shared customer is a singleton: one customer for the whole run,
// on the shop, signed in once by the setup. Every test of a file that
// calls startAsTheSharedCustomer() starts as this customer. That is
// safe only while each of those tests only reads, so this one door
// checks it after every test (lesson 2.3.5).

// The file the setup writes and these tests start from
export const sharedCustomerFile = "playwright/.auth/customer.json";

// How many orders the customer signed in on the request has
async function countOrders(request: APIRequestContext) {
  const response = await new OrdersApi(request).list();
  return (await readOrders(response)).length;
}

// Called once at the top of a test file: every test in it starts
// signed in as the shared customer, and must leave the customer's
// orders as it found them
export function startAsTheSharedCustomer() {
  test.use({ storageState: sharedCustomerFile });

  // A worker runs one test at a time, so this holds the count taken
  // when its test started. Tests in other workers can still add orders
  let ordersBefore = 0;

  test.beforeEach(async ({ page }) => {
    ordersBefore = await countOrders(page.request);
  });

  test.afterEach(async ({ page }) => {
    const ordersAfter = await countOrders(page.request);
    if (ordersAfter !== ordersBefore) {
      throw new Error(
        `The shared customer's orders changed while this test ran: ` +
          `${ordersBefore} before it, ${ordersAfter} after. A test ` +
          `that changes a customer takes its own: the customer fixture.`,
      );
    }
  });
}
