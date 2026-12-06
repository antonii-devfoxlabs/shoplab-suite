import { test, expect } from "@playwright/test";
import { newCustomer } from "../../helpers/customers.ts";

test("a new customer can sign up", { tag: "@SL-1" }, async ({ page }) => {
  // Arrange
  const customer = newCustomer();
  await page.goto("/sign-up");
  await page.getByLabel("First name").fill(customer.firstName);
  await page.getByLabel("Last name").fill(customer.lastName);
  await page.getByLabel("Email").fill(customer.email);
  await page.getByLabel("Password").fill(customer.password);

  // Act
  await page.getByRole("button", { name: "Create Account" }).click();

  // Assert
  await expect(page).toHaveURL("/catalogue");
});
