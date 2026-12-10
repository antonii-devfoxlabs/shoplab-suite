import { test, type APIRequestContext } from "@playwright/test";
import { expect } from "../api/expect.ts";
import { OrdersApi, readOrder, type Order } from "../api/orders-api.ts";
import { addToCart } from "../helpers/cart.ts";
import { anOrder } from "./checkout.ts";
import { type Product } from "./products.ts";

// Domain actions: journeys that many tests walk before the part they are
// about, each one function named as the shop says it. A test calls one in
// its Arrange; its Act and its checks stay in the test.

// Places an order of one product for the customer signed in on the
// request, through the API, and hands back the order. A test about
// placing an order does not call it: it places the order itself.
export async function placeAnOrder(
  request: APIRequestContext,
  product: Product,
): Promise<Order> {
  return test.step(`place an order for ${product.name}`, async (step) => {
    await addToCart(request, product);
    const details = anOrder().build();
    await step.attach("order details", {
      body: JSON.stringify(details, null, 2),
      contentType: "application/json",
    });
    const placed = await new OrdersApi(request).place(details);
    await expect(placed).toHaveStatus(201);
    return readOrder(placed);
  });
}
