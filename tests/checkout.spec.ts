import {
  test as base,
  expect,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

// A new customer, signed in on the page: their email, and the page's
// own request, which shares the page's cookies
type Customer = { email: string; request: APIRequestContext };

const test = base.extend<{ customer: Customer; cart: string }>({
  customer: async ({ page }, use) => {
    // Setup: sign up a new invented customer through the page's request
    const email = `ana.${crypto.randomUUID()}@example.com`;
    const signUp = await page.request.post("/api/v1/auth/sign-up", {
      data: {
        firstName: "Ana",
        lastName: "Lopez",
        email,
        password: "practice-only",
      },
    });
    expect(signUp.status()).toBe(201);

    await use({ email, request: page.request });

    // Teardown: cancel every order the test left open
    const response = await page.request.get("/api/v1/orders");
    expect(response.status()).toBe(200);
    const body = await response.json();
    for (const order of body.orders) {
      if (order.canCancel) {
        const cancelled = await page.request.post(
          `/api/v1/orders/${order.id}/cancel`,
        );
        expect(cancelled.status()).toBe(200);
      }
    }
  },

  cart: async ({ customer }, use) => {
    // Setup: one Desk Mat in the customer's cart. The value is the
    // product's name, as the pages show it.
    const added = await customer.request.post("/api/v1/cart/items", {
      data: { productId: 11, quantity: 1 },
    });
    expect(added.status()).toBe(201);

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

test.describe("the checkout form", () => {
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
