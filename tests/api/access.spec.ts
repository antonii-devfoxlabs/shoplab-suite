import { type APIRequestContext } from "@playwright/test";
import { test, expect } from "../../fixtures/customers.ts";
import { OrdersApi, readOrder } from "../../api/orders-api.ts";
import { settings } from "../../config/settings.ts";
import { placeAnOrder } from "../../domain/orders.ts";
import { deskMat } from "../../domain/products.ts";
import { signInOwnCustomer } from "../../helpers/customers.ts";

// Who asks: the owner of the order, another signed-in customer, and a
// guest with no session at all
type Who = "owner" | "another customer" | "guest";

// One row of the access matrix: an action on Ana's order, and what
// each role may do. "Refused" is judged by what happened to the order,
// not by the status code: the order is not shown, or not changed.
type Action = {
  action: string;
  allowed: Who[];
  // Did the answer show Ana's order?
  shows?: (orders: OrdersApi, orderId: number) => Promise<boolean>;
  // Did the request change Ana's order? Read back as Ana afterwards.
  changes?: (orders: OrdersApi, orderId: number) => Promise<unknown>;
};

// The ids an answer holds, whether it carries one order or a list.
// An answer that carries neither shows no order.
function idsIn(body: unknown): number[] {
  if (typeof body !== "object" || body === null) return [];
  const record = body as Record<string, unknown>;
  const orders = record.orders ?? (record.order ? [record.order] : []);
  if (!Array.isArray(orders)) return [];
  return orders
    .map((order) => (order as { id?: unknown }).id)
    .filter((id): id is number => typeof id === "number");
}

async function bodyOf(response: { json(): Promise<unknown> }) {
  return response.json().catch(() => null);
}

const matrix: Action[] = [
  {
    action: "read the order",
    allowed: ["owner"],
    shows: async (orders, orderId) =>
      idsIn(await bodyOf(await orders.read(orderId))).includes(orderId),
  },
  {
    action: "list the orders",
    allowed: ["owner"],
    shows: async (orders, orderId) =>
      idsIn(await bodyOf(await orders.list())).includes(orderId),
  },
  {
    action: "cancel the order",
    allowed: ["owner"],
    changes: (orders, orderId) => orders.cancel(orderId),
  },
];

const everyone: Who[] = ["owner", "another customer", "guest"];

test.describe("who may touch an order", { tag: "@SL-8" }, () => {
  for (const row of matrix) {
    for (const who of everyone) {
      const allowed = row.allowed.includes(who);
      const verdict = allowed ? "allowed" : "refused";

      test(`${row.action}: ${who} is ${verdict}`, async ({
        customer,
        playwright,
      }) => {
        // Arrange: Ana, the pool's customer, places an order. The other
        // two ask on requests of their own, so no cookie is shared.
        const ana = new OrdersApi(customer.request);
        const order = await placeAnOrder(customer.request, deskMat);
        const others: APIRequestContext[] = [];
        let asker = customer.request;
        if (who !== "owner") {
          asker = await playwright.request.newContext({
            baseURL: settings.SHOPLAB_URL,
          });
          others.push(asker);
          if (who === "another customer") {
            await signInOwnCustomer(asker, "second-customer");
          }
        }
        const orders = new OrdersApi(asker);

        // Act and assert
        if (row.shows) {
          expect(await row.shows(orders, order.id)).toBe(allowed);
        }
        if (row.changes) {
          await row.changes(orders, order.id);
          const read = await ana.read(order.id);
          await expect(read).toHaveStatus(200);
          expect((await readOrder(read)).status).toBe(
            allowed ? "cancelled" : "processing",
          );
        }

        for (const request of others) await request.dispose();
      });
    }
  }
});
