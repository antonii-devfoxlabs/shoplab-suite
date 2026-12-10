import { test, expect } from "../../fixtures/shop.ts";
import { euros } from "../../helpers/money.ts";

test.describe("the home page", () => {
  test("names the free-delivery line", { tag: "@SL-6" }, async ({ page }) => {
    // Act
    await page.goto("/");

    // Assert: free from €50.00 of goods, written the shop's way
    await expect(
      page.getByText(`from ${euros(5000)} of goods`),
    ).toBeVisible();
  });
});
