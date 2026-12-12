import { expect } from "../../api/expect.ts";
import { OrdersApi, readOrder } from "../../api/orders-api.ts";
import { settings } from "../../config/settings.ts";
import { anOrder } from "../../domain/checkout.ts";
import { deskMat } from "../../domain/products.ts";
import { test } from "../../fixtures/order-rows.ts";
import { addToCart } from "../../helpers/cart.ts";

// SV-14 of the services: what the orders service stores for an order,
// read in its database. Build 1.0 on the web gives the suite no
// database address: there these tests are skipped.
test.describe("the stored order", { tag: "@SV-14" }, () => {
  test.skip(
    settings.SHOPLAB_DATABASE_URL === undefined,
    "needs the services' database: run with SHOPLAB_ENV=services",
  );

  test("a placed order is stored as the answer says", async ({
    orderRows,
    request,
  }) => {
    // Arrange: a name of this test's own, so the row can only be this
    // test's order
    const fullName = `Lena ${crypto.randomUUID().slice(0, 8)}`;
    await addToCart(request, deskMat);

    // Act
    const placed = await new OrdersApi(request).place(
      anOrder().withFullName(fullName).build(),
    );

    // Assert: the answer first, then the rows it stands for
    await expect(placed).toHaveStatus(201);
    const order = await readOrder(placed);
    expect(await orderRows.order(order.id)).toEqual([
      {
        id: order.id,
        status: "processing",
        delivery_method: "courier",
        full_name: fullName,
        total_cents: 2699,
        placed_at: new Date(order.placedAt),
      },
    ]);
    expect(await orderRows.items(order.id)).toEqual([
      { product_name: "Desk Mat", unit_price_cents: 2200, quantity: 1 },
    ]);
  });
});
