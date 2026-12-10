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
      cart,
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
      await expect(checkoutPage.text(`${cart} × 1`)).toBeVisible();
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
});
