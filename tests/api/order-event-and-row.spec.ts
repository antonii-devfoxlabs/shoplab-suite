import { expect } from "../../api/expect.ts";
import { eventOfOrder } from "../../api/order-events.ts";
import { OrdersApi, readOrder } from "../../api/orders-api.ts";
import { settings } from "../../config/settings.ts";
import { anOrder } from "../../domain/checkout.ts";
import { deskMat } from "../../domain/products.ts";
import { test } from "../../fixtures/order-rows.ts";
import { addToCart } from "../../helpers/cart.ts";

// SV-14 of the services: the warehouse packs from the order's event, and
// the shop keeps its row. Both must tell the same order, or the
// warehouse packs an order that was never stored (lesson 2.9.12).
test.describe("the order's event and its row", { tag: "@SV-14" }, () => {
  test.skip(
    settings.SHOPLAB_DATABASE_URL === undefined,
    "needs the services' database: run with SHOPLAB_ENV=services",
  );

  test("tell the same order", async ({ orderEvents, orderRows, request }) => {
    // Arrange: the fixture listens already; a name of this test's own
    const fullName = `Kofi ${crypto.randomUUID().slice(0, 8)}`;
    await addToCart(request, deskMat);

    // Act
    const placed = await new OrdersApi(request).place(
      anOrder().withFullName(fullName).build(),
    );

    // Assert: the event and the row, each against the test's own name
    await expect(placed).toHaveStatus(201);
    const order = await readOrder(placed);
    const event = await eventOfOrder(orderEvents.heard, order.id);
    expect(event).toMatchObject({ fullName, totalCents: 2699 });
    expect(await orderRows.order(order.id)).toMatchObject([
      { full_name: fullName, total_cents: 2699 },
    ]);
  });
});
