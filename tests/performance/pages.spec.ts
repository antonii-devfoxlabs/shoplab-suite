import { test, expect } from "../../fixtures/shop.ts";
import { deskMat } from "../../domain/products.ts";
import {
  interactionLatency,
  loadMetrics,
} from "../../helpers/performance.ts";

// The budgets of docs/performance.md: limits agreed before the run, from
// what a visitor notices, not from the fastest run on a laptop
const budget = {
  largestContentfulPaint: 2500,
  layoutShift: 0.1,
  interaction: 200,
};

// Pages a guest can open, each measured once it shows its main heading
const guestPages = [
  { name: "the home page", path: "/" },
  { name: "Desk Mat's page", path: `/products/${deskMat.id}` },
];

test.describe("page performance", () => {
  for (const { name, path } of guestPages) {
    test(`${name} loads within its budget`, async ({ page }) => {
      // Act
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const metrics = await loadMetrics(page);

      // Assert: both, so a red run names every measure over its budget
      expect
        .soft(metrics.largestContentfulPaint, "largest contentful paint")
        .toBeLessThanOrEqual(budget.largestContentfulPaint);
      expect
        .soft(metrics.layoutShift, "layout shift")
        .toBeLessThanOrEqual(budget.layoutShift);
    });
  }

  test(
    "Add to Cart answers within its budget",
    { tag: "@SL-4" },
    async ({ productPage, header }) => {
      // Arrange
      await productPage.goto(deskMat.id);

      // Act: the latency of the click, measured while the badge changes
      const latency = await interactionLatency(productPage.page, async () => {
        await productPage.addToCartButton.click();
        await expect(header.cartCount).toHaveText("1");
      });

      // Assert
      expect(latency, "interaction latency").toBeLessThanOrEqual(
        budget.interaction,
      );
    },
  );
});
