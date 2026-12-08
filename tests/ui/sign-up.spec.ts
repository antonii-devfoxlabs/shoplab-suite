import { test, expect } from "../../fixtures/shop.ts";
import { newCustomer } from "../../helpers/customers.ts";

test(
  "a new customer can sign up",
  { tag: "@SL-1" },
  async ({ page, signUpPage }) => {
    // Arrange
    await signUpPage.goto();
    await signUpPage.fill(newCustomer());

    // Act
    await signUpPage.createAccount();

    // Assert
    await expect(page).toHaveURL("/catalogue");
  },
);
