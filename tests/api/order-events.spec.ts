import { eventOfOrder } from "../../api/order-events.ts";
import { expect } from "../../api/expect.ts";
import { OrdersApi, readOrder } from "../../api/orders-api.ts";
import { settings } from "../../config/settings.ts";
import { anOrder } from "../../domain/checkout.ts";
import { deskMat } from "../../domain/products.ts";
import { test } from "../../fixtures/order-events.ts";
import { addToCart } from "../../helpers/cart.ts";

// SV-14 of the services: the event the shop publishes for each order.
// Build 1.0 on the web publishes none: there these tests are skipped.
test.describe("the order.placed event", { tag: "@SV-14" }, () => {
  test.skip(
    settings.SHOPLAB_EVENTS_URL === undefined,
    "needs the services' broker and order feed: run with SHOPLAB_ENV=services",
  );

  test("the order feed shows a new order", async ({ orderFeed, request }) => {
    // Arrange: the fixture listens already. The feed sends nothing again
    await addToCart(request, deskMat);

    // Act
    const placed = await new OrdersApi(request).place(anOrder().build());

    // Assert: the answer first, then the event that comes with it
    await expect(placed).toHaveStatus(201);
    const order = await readOrder(placed);
    const event = await eventOfOrder(orderFeed.heard, order.id);
    expect(event.lines).toEqual([{ productName: "Desk Mat", quantity: 1 }]);
  });

  test("a new order's event reaches a queue of the test's own", async ({
    orderEvents,
    request,
  }) => {
    // Arrange
    await addToCart(request, deskMat);

    // Act
    const placed = await new OrdersApi(request).place(anOrder().build());

    // Assert: the event says what the order says
    await expect(placed).toHaveStatus(201);
    const order = await readOrder(placed);
    const event = await eventOfOrder(orderEvents.heard, order.id);
    expect(event).toMatchObject({
      fullName: order.fullName,
      totalCents: 2699,
    });
  });

  test("a refused order publishes nothing", async ({
    orderEvents,
    request,
  }) => {
    // Arrange: names of this test's own, to find its events among those
    // of every other test that runs at the same time
    const word = crypto.randomUUID().slice(0, 8);
    const ordersApi = new OrdersApi(request);

    // Act: the cart is empty, so the shop refuses the order
    const refused = await ordersApi.place(
      anOrder().withFullName(`Refused ${word}`).build(),
    );

    // Assert: silence proves nothing, so the test places an order that
    // is published, as a marker. One service publishes in order: once
    // the marker's event is here, an event of the refused order would
    // have come before it
    await expect(refused).toHaveStatus(409);
    await addToCart(request, deskMat);
    const marker = await ordersApi.place(
      anOrder().withFullName(`Marker ${word}`).build(),
    );
    await expect(marker).toHaveStatus(201);
    await eventOfOrder(orderEvents.heard, (await readOrder(marker)).id);
    const aboutRefused = orderEvents.heard.events.filter(
      (event) => event.fullName === `Refused ${word}`,
    );
    expect(aboutRefused).toEqual([]);
  });
});
