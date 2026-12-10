import { test, expect } from "@playwright/test";
import { CartApi, readCart } from "../../api/cart-api.ts";
import { CartTable } from "../../components/cart-table.ts";
import { birdFeeder, deskMat } from "../../domain/products.ts";
import { addToCart, emptyCart } from "../../helpers/cart.ts";
import { skipSignUpOnCiUnlessAllowed } from "../../helpers/customers.ts";
import { startAsTheSharedCustomer } from "../../helpers/shared-customer.ts";
import {
  aNewCustomer,
  chooseSignInWay,
  thePoolsSharedAccount,
} from "../../helpers/sign-in.ts";

// Every test in this file starts signed in as the shared customer, and
// only reads. A test that changes a customer goes where each test gets
// its own: the customer fixture.
startAsTheSharedCustomer();

// These checks know Ana Lopez, with no orders: the new invented
// customer, or the pool's shared account. Any other way skips them.
const way = chooseSignInWay();
test.skip(
  way !== aNewCustomer && way !== thePoolsSharedAccount,
  "needs Ana Lopez with no orders; the setup took another way",
);

// Where the setup may not sign that customer up, skip these too
if (way === aNewCustomer) {
  skipSignUpOnCiUnlessAllowed();
}

test.describe("pages of a signed-in customer", () => {
  test(
    "the account page shows the customer's name",
    { tag: "@SL-2" },
    async ({ page }) => {
      // Act
      await page.goto("/account");

      // Assert
      await expect(page.getByTestId("account-name")).toHaveText("Ana Lopez");
    },
  );

  test(
    "the orders page says there are no orders yet",
    { tag: "@SL-8" },
    async ({ page }) => {
      // Act
      await page.goto("/orders");

      // Assert
      await expect(page.getByTestId("orders-empty")).toHaveText(
        "You have not ordered anything yet.",
      );
    },
  );
});

test.describe("the shared customer's cart", { tag: "@SL-4" }, () => {
  test("shows the product the customer put in it", async ({ page }) => {
    // Arrange: one Bird Feeder, and nothing else
    await emptyCart(page.request);
    await addToCart(page.request, birdFeeder);

    // Act
    await page.goto("/cart");

    // Assert
    const cartTable = new CartTable(page);
    await expect(cartTable.row("Bird Feeder")).toHaveCount(1);
    await expect(cartTable.root.getByRole("row")).toHaveCount(2);
  });

  test("keeps two Desk Mats on one line", async ({ page }) => {
    // Arrange
    await emptyCart(page.request);

    // Act
    await addToCart(page.request, deskMat, 2);

    // Assert
    const cart = await readCart(await new CartApi(page.request).read());
    expect(cart.lines).toMatchObject([
      { productName: "Desk Mat", quantity: 2 },
    ]);
  });
});
