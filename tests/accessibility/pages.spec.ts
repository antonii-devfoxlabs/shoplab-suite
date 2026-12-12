import { test, expect } from "../../fixtures/shop.ts";
import { accessibilityFindings } from "../../helpers/accessibility.ts";

// Pages a guest can open, each scanned once it shows its main heading
const guestPages = [
  { name: "the home page", path: "/" },
  { name: "the sign-in page", path: "/sign-in" },
  { name: "a product's page", path: "/products/10" },
];

test.describe("rules a machine can check", () => {
  for (const { name, path } of guestPages) {
    test(`${name} breaks no rule`, async ({ page }) => {
      // Act
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      // Assert
      expect(await accessibilityFindings(page)).toEqual([]);
    });
  }

  test("the cart breaks only the rule already reported", async ({ page }) => {
    // Act
    await page.goto("/cart");
    await expect(page.getByTestId("cart-summary-total")).toBeVisible();

    // Assert: the summary's note is a paragraph inside its list of terms
    // (docs/accessibility.md). Reported, so it is allowed here, on this
    // element only. When the shop fixes it, this goes red: delete it
    expect(await accessibilityFindings(page)).toEqual([
      "definition-list: dl",
    ]);
  });
});
