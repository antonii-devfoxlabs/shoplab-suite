import { type APIRequestContext, type Page } from "@playwright/test";
import { test as base, expect } from "../../fixtures/shop.ts";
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

// Fills every field of the checkout form with valid, invented values.
// The full name is filled in already, from the account.
async function fillCheckoutForm(page: Page) {
  await page.getByLabel("Phone").fill("+44 20 7946 0000");
  await page.getByLabel("Address").fill("1 Test Street");
  await page.getByLabel("City").fill("London");
  await page.getByLabel("Postcode").fill("SW1A1AA");
}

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
    page,
    cart,
  }) => {
    // Arrange
    await page.goto("/checkout");
    await fillCheckoutForm(page);

    // Act
    await page.getByRole("button", { name: "Place Order" }).click();

    // Assert
    await expect(
      page.getByRole("button", { name: "Cancel Order" }),
    ).toBeVisible();
    await expect(page.getByRole("cell", { name: cart })).toBeVisible();
  });

  for (const field of requiredFields) {
    test(`refuses an empty field: ${field.label}`, async ({ page, cart }) => {
      // Arrange
      await page.goto("/checkout");
      await fillCheckoutForm(page);
      await page.getByLabel(field.label).fill("");

      // Act
      await page.getByRole("button", { name: "Place Order" }).click();

      // Assert
      await expect(page.getByText(field.message)).toBeVisible();
      await expect(page).toHaveURL("/checkout");
      await expect(page.getByText(`${cart} × 1`)).toBeVisible();
    });
  }
});
