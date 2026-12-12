import { test as base, expect } from "../../fixtures/shop.ts";
import { deliveryAddress } from "../../domain/checkout.ts";
import { placeAnOrder } from "../../domain/orders.ts";
import { deskMat } from "../../domain/products.ts";
import { addToCart } from "../../helpers/cart.ts";

// The checkout's own part, on top of the shop's: a cart to check out
const test = base.extend<{ cart: string }>({
  cart: async ({ customer }, use) => {
    // Setup: one Desk Mat in the customer's cart. The value is the
    // product's name, as the pages show it.
    await addToCart(customer.request, deskMat);

    await use(deskMat.name);
  },
});

// Every field the form needs, with the message the shop shows when it
// is empty
const requiredFields = [
  { label: "Full name", message: "Full name is required" },
  { label: "Phone", message: "Phone is required" },
  { label: "Address", message: "Address is required" },
  { label: "City", message: "City is required" },
  { label: "Postcode", message: "Postcode is required" },
];

test.describe("the checkout form", { tag: "@SL-7" }, () => {
  test("places the order when every field is filled", async ({
    checkoutPage,
    orderPage,
    cart,
  }) => {
    // Arrange
    await checkoutPage.goto();
    await checkoutPage.fill(deliveryAddress);

    // Act
    await checkoutPage.placeOrder();

    // Assert
    await expect(orderPage.cancelOrderButton).toBeVisible();
    await expect(orderPage.line(cart)).toBeVisible();
  });

  for (const field of requiredFields) {
    test(`refuses an empty field: ${field.label}`, async ({
      page,
      checkoutPage,
      keptCart,
    }) => {
      // Arrange
      await checkoutPage.goto();
      await checkoutPage.fill(deliveryAddress);
      await checkoutPage.field(field.label).fill("");

      // Act
      await checkoutPage.placeOrder();

      // Assert
      await expect(checkoutPage.text(field.message)).toBeVisible();
      await expect(page).toHaveURL("/checkout");
      await expect(
        checkoutPage.text(`${keptCart.product} × 1`),
      ).toBeVisible();
    });
  }
});

test.describe("an order", { tag: "@SL-8" }, () => {
  test("can be cancelled while it is Processing", async ({
    customer,
    orderPage,
  }) => {
    // Arrange: an order, placed through the API, and its page
    const order = await placeAnOrder(customer.request, deskMat);
    await orderPage.goto(order.id);

    // Act
    await orderPage.cancelOrder();

    // Assert
    await expect(orderPage.status).toHaveText("Cancelled");
    await expect(orderPage.cancelOrderButton).toHaveCount(0);
  });

  test("is on the list of orders", async ({ customer, page }) => {
    // Arrange: an order of the test's own customer, placed through the API
    const order = await placeAnOrder(customer.request, deskMat);

    // Act
    await page.goto("/orders");

    // Assert
    await expect(page.getByTestId(`orders-order-${order.id}`)).toBeVisible();
  });

  test("shows the day it was placed", async ({ customer, page }) => {
    // Arrange: an order placed now, through the API. Its day is the
    // shop's own time of the order, in the suite's time zone
    // (playwright.config.ts): the moment and the zone the page uses.
    const order = await placeAnOrder(customer.request, deskMat);
    const day = new Date(order.placedAt).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Europe/Kyiv",
    });

    // Act
    await page.goto("/orders");

    // Assert
    await expect(page.getByTestId(`orders-order-${order.id}`)).toContainText(
      day,
    );
  });

  test("shows when it was placed, in the customer's time zone", async ({
    customer,
    page,
  }) => {
    // Arrange: an order, and a time the test chooses for it. The shop
    // keeps times in UTC; 23:00 on 30 November in UTC is already
    // 1 December in Kyiv, the suite's time zone (playwright.config.ts)
    const order = await placeAnOrder(customer.request, deskMat);
    await page.route("**/api/v1/orders", async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      for (const listed of body.orders) {
        listed.placedAt = "2026-11-30T23:00:00.000Z";
      }
      await route.fulfill({ response, json: body });
    });

    // Act
    await page.goto("/orders");

    // Assert: the day and the time, each on its own. The browser writes
    // what stands between them: "1 Dec 2026, 01:00" in Chromium and
    // Firefox, "1 Dec 2026 at 01:00" in WebKit. SL-8 promises the time,
    // not how it is written (lesson 2.8.7)
    const listed = page.getByTestId(`orders-order-${order.id}`);
    await expect(listed).toContainText("1 Dec 2026");
    await expect(listed).toContainText("01:00");
  });
});
