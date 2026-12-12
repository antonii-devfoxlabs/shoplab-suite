import { test, expect } from "@playwright/test";
import { skipSignUpOnCiUnlessAllowed } from "../../helpers/customers.ts";
import { startAsTheSharedCustomer } from "../../helpers/shared-customer.ts";
import {
  aNewCustomer,
  chooseSignInWay,
  thePoolsSharedAccount,
} from "../../helpers/sign-in.ts";
import { skipWithoutBrowserServer } from "../../helpers/visual.ts";

skipWithoutBrowserServer();

// Signed in as the shared customer, who only reads (lesson 2.3.5)
startAsTheSharedCustomer();

// The picture knows Ana Lopez: the new invented customer, or the pool's
// shared account. Any other way skips it, as in tests/ui/account.spec.ts
const way = chooseSignInWay();
test.skip(
  way !== aNewCustomer && way !== thePoolsSharedAccount,
  "needs Ana Lopez; the setup took another way",
);
if (way === aNewCustomer) {
  skipSignUpOnCiUnlessAllowed();
}

test.describe("how the account page looks", () => {
  test("the account page, without the email", async ({ page }) => {
    // Act
    await page.goto("/account");

    // Assert: the email is the pool's, different on every machine, so a
    // pink box covers it. The functional test checks the text
    await expect(page).toHaveScreenshot("account.png", {
      mask: [page.getByTestId("account-email")],
    });
  });
});
