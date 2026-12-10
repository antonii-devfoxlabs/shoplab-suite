import { test, expect } from "../../fixtures/customers.ts";
import { AccountsApi } from "../../api/accounts-api.ts";
import { readError } from "../../api/api-error.ts";
import { OrdersApi, readOrder, readOrders } from "../../api/orders-api.ts";
import { anOrder, type DeliveryMethod } from "../../domain/checkout.ts";
import { placeAnOrder } from "../../domain/orders.ts";
import { deskMat } from "../../domain/products.ts";
import { addToCart } from "../../helpers/cart.ts";
import {
  signInOwnCustomer,
  signUpCustomer,
} from "../../helpers/customers.ts";

test.describe("the orders API", { tag: "@SL-8" }, () => {
  test("a new customer has no orders yet", async ({ request }) => {
    // Arrange: only a new customer has no orders, so this test signs one
    // up even when there is an account pool
    await signUpCustomer(request);
    const ordersApi = new OrdersApi(request);

    // Act
    const response = await ordersApi.list();

    // Assert
    await expect(response).toHaveStatus(200);
    expect(await readOrders(response)).toEqual([]);
  });

  test("a customer who signs in again can read the orders", async ({
    customer,
  }) => {
    // Arrange
    const accountsApi = new AccountsApi(customer.request);
    await accountsApi.signOut();

    // Act
    const signIn = await accountsApi.signIn(
      customer.email,
      customer.password,
    );

    // Assert
    await expect(signIn).toHaveStatus(200);
    const response = await new OrdersApi(customer.request).list();
    await expect(response).toHaveStatus(200);
  });

  test("a placed order can be read back", async ({ customer }) => {
    // Arrange
    const ordersApi = new OrdersApi(customer.request);
    await addToCart(customer.request, deskMat);

    // Act
    const placed = await ordersApi.place(anOrder().build());

    // Assert
    await expect(placed).toHaveStatus(201);
    const order = await readOrder(placed);
    const read = await ordersApi.read(order.id);
    await expect(read).toHaveStatus(200);
    expect(await readOrder(read)).toMatchObject({
      id: order.id,
      status: "processing",
      lines: [{ productName: "Desk Mat", quantity: 1 }],
    });
  });

  test("cancelling a new order marks it cancelled", async ({ customer }) => {
    // Arrange
    const ordersApi = new OrdersApi(customer.request);
    const order = await placeAnOrder(customer.request, deskMat);

    // Act
    const response = await ordersApi.cancel(order.id);

    // Assert
    await expect(response).toHaveStatus(200);
    expect(await readOrder(response)).toMatchObject({
      status: "cancelled",
      canCancel: false,
    });
    const read = await ordersApi.read(order.id);
    await expect(read).toHaveStatus(200);
    expect((await readOrder(read)).status).toBe("cancelled");
  });
});

// The phone rule of SL-7: 7 to 15 digits; spaces and + ( ) - are
// allowed. One value from each class, and the values at its edges.
const acceptedPhones = [
  { phone: "1234567", why: "7 digits, the fewest" },
  { phone: "123456789012345", why: "15 digits, the most" },
  { phone: "+44 20 7946 0000", why: "spaces and a plus sign" },
];

const refusedPhones = [
  { phone: "123456", why: "6 digits, one too few" },
  { phone: "1234567890123456", why: "16 digits, one too many" },
  { phone: "020.7946.0000", why: "a dot, which is not allowed" },
  { phone: "", why: "an empty phone" },
];

test.describe("the phone rule at checkout", { tag: "@SL-7" }, () => {
  for (const phoneCase of acceptedPhones) {
    test(`accepts ${phoneCase.why}: "${phoneCase.phone}"`, async ({
      customer,
    }) => {
      // Arrange
      const ordersApi = new OrdersApi(customer.request);
      await addToCart(customer.request, deskMat);

      // Act
      const placed = await ordersApi.place(
        anOrder().withPhone(phoneCase.phone).build(),
      );

      // Assert
      await expect(placed).toHaveStatus(201);
      expect((await readOrder(placed)).phone).toBe(phoneCase.phone);
    });
  }

  for (const phoneCase of refusedPhones) {
    test(`refuses ${phoneCase.why}: "${phoneCase.phone}"`, async ({
      customer,
    }) => {
      // Arrange: the account may hold orders of earlier tests, so count
      // them first
      const ordersApi = new OrdersApi(customer.request);
      const ordersBefore = await readOrders(await ordersApi.list());
      await addToCart(customer.request, deskMat);

      // Act
      const placed = await ordersApi.place(
        anOrder().withPhone(phoneCase.phone).build(),
      );

      // Assert
      await expect(placed).toHaveStatus(400);
      const error = await readError(placed);
      expect(error.code).toBe("validation_failed");
      expect(error.fields).toEqual({ phone: expect.any(String) });
      const orders = await ordersApi.list();
      await expect(orders).toHaveStatus(200);
      expect(await readOrders(orders)).toHaveLength(ordersBefore.length);
    });
  }
});

// SL-6 and SL-7: courier and post need an address; a pickup point does
// not
const methodsThatNeedAnAddress: DeliveryMethod[] = ["courier", "post"];

test.describe("the address at checkout", { tag: "@SL-7" }, () => {
  test("a pickup order needs no address", async ({ customer }) => {
    // Arrange
    const ordersApi = new OrdersApi(customer.request);
    await addToCart(customer.request, deskMat);

    // Act
    const placed = await ordersApi.place(
      anOrder().deliveredBy("pickup").withoutAddress().build(),
    );

    // Assert
    await expect(placed).toHaveStatus(201);
    expect(await readOrder(placed)).toMatchObject({
      deliveryMethod: "pickup",
      addressLine: null,
    });
  });

  for (const method of methodsThatNeedAnAddress) {
    test(`refuses a ${method} order with no address`, async ({
      customer,
    }) => {
      // Arrange
      const ordersApi = new OrdersApi(customer.request);
      await addToCart(customer.request, deskMat);

      // Act
      const placed = await ordersApi.place(
        anOrder().deliveredBy(method).withoutAddress().build(),
      );

      // Assert
      await expect(placed).toHaveStatus(400);
      const error = await readError(placed);
      expect(error.code).toBe("validation_failed");
      expect(error.fields).toEqual({
        addressLine: "Address is required",
        city: "City is required",
        postcode: "Postcode is required",
      });
    });
  }
});

test.describe("what the orders API refuses", { tag: "@SL-8" }, () => {
  test("another customer cannot cancel the order", async ({ request }) => {
    // Arrange: two accounts with two roles. Ana places an order, then
    // the second customer signs in on the same request
    const ordersApi = new OrdersApi(request);
    const ana = await signInOwnCustomer(request, "customer");
    const order = await placeAnOrder(request, deskMat);
    await signInOwnCustomer(request, "second-customer");

    // Act
    const response = await ordersApi.cancel(order.id);

    // Assert
    await expect(response).toHaveStatus(404);
    expect((await readError(response)).code).toBe("not_found");
    const signIn = await new AccountsApi(request).signIn(
      ana.email,
      ana.password,
    );
    await expect(signIn).toHaveStatus(200);
    const read = await ordersApi.read(order.id);
    await expect(read).toHaveStatus(200);
    expect((await readOrder(read)).status).toBe("processing");

    // Clean up
    const cancelled = await ordersApi.cancel(order.id);
    await expect(cancelled).toHaveStatus(200);
  });
});
