import { test as base } from "@playwright/test";

// This branch is the project step of Module 9. Some of its reds are
// played here, the way lessons 9.2 to 9.5 played a failing shop: by
// changing what the page receives. Read this file only after you have
// written down all six diagnoses: it gives the answers away.

export const test = base.extend<{ plantedNetwork: void }>({
  plantedNetwork: [
    async ({ page }, use, testInfo) => {
      if (testInfo.title === "places the order when every field is filled") {
        // A product fault: the shop's server fails when it places the
        // order
        await page.route("**/api/v1/orders", async (route) => {
          if (route.request().method() === "POST") {
            await route.fulfill({ status: 500 });
          } else {
            await route.continue();
          }
        });
      }

      if (testInfo.title === "removing Desk Mat leaves Cable Organizer") {
        // An environment fault: the cart's request gets no answer, as on
        // a lost connection
        await page.route("**/api/v1/cart", (route) => route.abort());
      }

      if (testInfo.title === "opening Cable Organizer shows its price") {
        // A shop whose speed changes from run to run: the product's
        // answer waits up to one second
        await page.route("**/api/v1/products/10", async (route) => {
          await wait(Math.random() * 1_000);
          await route.continue();
        });
      }

      await use();
    },
    { auto: true },
  ],
});

function wait(milliseconds: number) {
  return new Promise<void>((resolve) =>
    // oxlint-disable-next-line no-restricted-globals -- plays a slow shop
    setTimeout(() => resolve(), milliseconds),
  );
}
