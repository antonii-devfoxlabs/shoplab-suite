import { test, expect } from "../../fixtures/shop.ts";
import { CartTable } from "../../components/cart-table.ts";
import { deliveryAddress } from "../../domain/checkout.ts";
import { deskMat } from "../../domain/products.ts";

// A journey: one customer's whole path, through the pages, in one test.
// Every behaviour on the way has a short test of its own. This one checks
// only what one page hands on to the next, so a red here means the pages
// no longer join up (lesson 2.5.6).
test.describe("journeys", () => {
  test("a customer buys a Desk Mat and finds the order", async ({
    page,
    // Asked for, never read: the page signs in as this test's own
    // customer. The _ tells the lint that it is not read on purpose
    customer: _signedIn,
    catalogue,
    productPage,
    header,
    checkoutPage,
    orderPage,
  }) => {
    await test.step("open the Desk Mat from a search", async () => {
      await catalogue.search(deskMat.name);
      await catalogue.openProduct(deskMat.name);
      await expect(productPage.heading).toHaveText(deskMat.name);
    });

    await test.step("put one in the cart", async () => {
      await productPage.addToCart(1);
      await header.openCart();
      await expect(new CartTable(page).row(deskMat.name)).toHaveCount(1);
    });

    await test.step("check out", async () => {
      await page.getByRole("link", { name: "Checkout" }).click();
      await expect(checkoutPage.text(`${deskMat.name} × 1`)).toBeVisible();
      await checkoutPage.fill(deliveryAddress);
      await checkoutPage.placeOrder();
      await expect(orderPage.line(deskMat.name)).toBeVisible();
    });

    await test.step("find the order on the list", async () => {
      const orderId = new URL(page.url()).pathname.split("/").pop();
      await page.goto("/orders");
      await expect(page.getByTestId(`orders-order-${orderId}`)).toBeVisible();
    });
  });
});
