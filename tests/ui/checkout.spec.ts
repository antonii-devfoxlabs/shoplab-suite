import { type APIRequestContext } from "@playwright/test";
import { test as base, expect } from "../../fixtures/shop.ts";
import { deliveryAddress } from "../../domain/checkout.ts";
import { addToCart } from "../../helpers/cart.ts";
import { cancelOpenOrders, signUpCustomer } from "../../helpers/customers.ts";

// A new customer, signed in on the page: their email, and the page's
// own request, which shares the page's cookies
type Customer = { email: string; request: APIRequestContext };

const test = base.extend<{ customer: Customer; cart: string }>({
  customer: async ({ page }, use) => {
    // Setup: a new invented customer, signed up through the page's
    // request, so the page is signed in too
    const email = await signUpCustomer(page.request);

    await use({ email, request: page.request });

    // Teardown: cancel every order the test left open
    await cancelOpenOrders(page.request);
  },

  cart: async ({ customer }, use) => {
    // Setup: one Desk Mat in the customer's cart. The value is the
    // product's name, as the pages show it.
    await addToCart(customer.request, 11);

    await use("Desk Mat");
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
    checkoutPage,
    orderPage,
    cart,
  }) => {
    // Arrange: an order, placed through the checkout
    await checkoutPage.goto();
    await checkoutPage.fill(deliveryAddress);
    await checkoutPage.placeOrder();
    await expect(orderPage.line(cart)).toBeVisible();

    // Act
    await orderPage.cancelOrder();

    // Assert
    await expect(orderPage.status).toHaveText("Cancelled");
    await expect(orderPage.cancelOrderButton).toHaveCount(0);
  });
});
