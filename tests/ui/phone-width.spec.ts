import { test, expect } from "../../fixtures/shop.ts";
import { deskMat } from "../../domain/products.ts";

// SL-9: "Every page fits a phone screen 375 px wide without scrolling
// sideways." Whether a page fits is the page's own layout, so every
// project checks it at that width: Chromium on every run, the other
// engines and the emulated iPhone with the browser matrix (lesson 2.9.9)
test.use({ viewport: { width: 375, height: 667 } });

// Pages a guest can open, each measured once it shows its main heading
const guestPages = [
  { name: "the home page", path: "/" },
  { name: "the catalogue", path: "/catalogue" },
  { name: "Desk Mat's page", path: `/products/${deskMat.id}` },
  { name: "the sign-in page", path: "/sign-in" },
];

test.describe("fits a phone screen", { tag: "@SL-9" }, () => {
  for (const { name, path } of guestPages) {
    test(`${name} needs no sideways scroll`, async ({ page }) => {
      // Act
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      // Assert: the page is no wider than the screen. scrollWidth is how
      // wide the page is laid out; clientWidth, how wide the screen shows
      const width = await page.evaluate(() => ({
        page: document.documentElement.scrollWidth,
        screen: document.documentElement.clientWidth,
      }));
      expect(width.page, "the page's width").toBeLessThanOrEqual(
        width.screen,
      );
    });
  }
});
