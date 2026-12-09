import { test, expect } from "@playwright/test";
import { skipSignUpOnCiUnlessAllowed } from "../../helpers/customers.ts";
import { aNewCustomer, chooseSignInWay } from "../../helpers/sign-in.ts";

// Every test in this file starts signed in as the shared customer
test.use({ storageState: "playwright/.auth/customer.json" });

// These checks know the new invented customer: Ana Lopez, with no
// orders. When the setup takes another way, they wait.
test.skip(
  chooseSignInWay() !== aNewCustomer,
  "needs the new invented customer; the setup took another way",
);

// The setup signs that customer up, so where it may not, these wait too
skipSignUpOnCiUnlessAllowed();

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
