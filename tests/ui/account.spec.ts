import { test, expect } from "@playwright/test";
import { skipSignUpOnCiUnlessAllowed } from "../../helpers/customers.ts";
import { sharedAccount } from "../../helpers/account-pool.ts";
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
    "the account page shows the customer's email",
    { tag: "@SL-2" },
    async ({ page }) => {
      // Only the pool's shared account has an email known in advance: a
      // new customer gets a new one on every run. The visual test of
      // this page masks the email, so this test is what checks it
      test.skip(
        way !== thePoolsSharedAccount,
        "the email is known only for the pool's shared account",
      );

      // Act
      await page.goto("/account");

      // Assert
      await expect(page.getByTestId("account-email")).toHaveText(
        sharedAccount().email,
      );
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
