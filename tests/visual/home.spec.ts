import { test, expect } from "../../fixtures/shop.ts";
import { skipWithoutBrowserServer } from "../../helpers/visual.ts";

skipWithoutBrowserServer();

test.describe("how the home page looks", () => {
  test("the whole home page", async ({ page }) => {
    // Act
    await page.goto("/");

    // Assert: the page, top to bottom, against its baseline
    await expect(page).toHaveScreenshot("home.png", { fullPage: true });
  });
});
