import { test, expect } from "../../fixtures/shop.ts";

// No scan checks that a page works without a mouse: a test can, if you
// write it. Here the sign-in form, as a keyboard user goes through it
test.describe("the keyboard alone", () => {
  test(
    "Tab goes through the sign-in form in order, and Enter sends it",
    { tag: "@SL-2" },
    async ({ page }) => {
      // Arrange: a keyboard user gets past the header with Tab; the test
      // starts in the form's first field
      await page.goto("/sign-in");
      await page.getByLabel("Email").focus();
      await page.keyboard.type("nobody@example.com");

      // Act and assert: each Tab moves to the next thing in the form
      await page.keyboard.press("Tab");
      await expect(page.getByLabel("Password")).toBeFocused();
      await page.keyboard.type("not-the-password");
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("button", { name: "Sign In" }),
      ).toBeFocused();
      await page.keyboard.press("Enter");

      // Assert: the form was sent; nobody has this account (SL-2)
      await expect(page.getByTestId("sign-in-form-error")).toHaveText(
        "The email or the password is wrong",
      );
    },
  );
});
