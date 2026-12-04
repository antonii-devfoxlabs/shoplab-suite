import { test, expect } from "@playwright/test";

test("adding a product puts it in the cart", async ({ page }) => {
  await page.goto("/catalogue");
  await page
    .getByRole("listitem")
    .filter({ hasText: "Cable Organizer" })
    .getByRole("button", { name: "Add to Cart" })
    .click();
  await expect(page.getByLabel("items in the cart")).toHaveText("1");
});
