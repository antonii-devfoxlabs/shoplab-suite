import { test, expect } from "../../fixtures/customers.ts";
import { OrdersApi, readOrder } from "../../api/orders-api.ts";
import { anOrder } from "../../domain/checkout.ts";
import { inventedNames } from "../../domain/people.ts";
import { deskMat } from "../../domain/products.ts";
import { addToCart } from "../../helpers/cart.ts";

// Real customers write names in many shapes. Each test places an order
// for an invented name of one shape, and reads it back: the shop must
// keep the name exactly as it was typed.
test.describe("the name on an order", { tag: "@SL-7" }, () => {
  for (const name of inventedNames) {
    test(`keeps ${name.shape}`, async ({ customer }) => {
      // Arrange
      const ordersApi = new OrdersApi(customer.request);
      await addToCart(customer.request, deskMat);

      // Act
      const placed = await ordersApi.place(
        anOrder().withFullName(name.fullName).build(),
      );

      // Assert: the order, read back, holds the name letter for letter
      await expect(placed).toHaveStatus(201);
      const read = await ordersApi.read((await readOrder(placed)).id);
      await expect(read).toHaveStatus(200);
      expect((await readOrder(read)).fullName).toBe(name.fullName);
    });
  }
});
