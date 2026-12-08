import { Given, When, Then, expect } from "../fixtures/bdd.ts";
import { deliveryAddress } from "../domain/checkout.ts";
import { addToCart } from "../helpers/cart.ts";

// The steps of the feature files. A line of a scenario runs the step
// with the same words.

Given(
  "Ana has placed an order for a Desk Mat",
  async ({ customer, checkoutPage, orderPage }) => {
    await addToCart(customer.request, 11);
    await checkoutPage.goto();
    await checkoutPage.fill(deliveryAddress);
    await checkoutPage.placeOrder();
    await orderPage.status.waitFor();
  },
);

When("she cancels the order", async ({ orderPage }) => {
  await orderPage.cancelOrder();
});

Then("the order says {string}", async ({ orderPage }, status: string) => {
  await expect(orderPage.status).toHaveText(status);
});
