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

  test("shows its three offers", async ({ page }) => {
    // Act
    await page.goto("/");

    // Assert: on the page, on any screen. Where they stand depends on
    // the window's width, and the shop promises no layout (lesson 2.5.5)
    await expect(page.getByText("Free delivery")).toBeVisible();
    await expect(page.getByText("Pay on delivery")).toBeVisible();
    await expect(page.getByText("WELCOME10")).toBeVisible();
  });
});
