import { test } from "@playwright/test";
import { expect } from "../../api/expect.ts";
import { CartApi, readCart } from "../../api/cart-api.ts";
import { settings } from "../../config/settings.ts";
import { deskMat } from "../../domain/products.ts";

// The services keep the shop's settings (shoplab-services, SV-9). Build
// 1.0 on the web has none, so there these tests are skipped.
test.skip(
  settings.SHOPLAB_ENV !== "services",
  "needs the services' settings: run with SHOPLAB_ENV=services",
);

// Every test sets the settings it relies on for its own cart. The shop's
// copy is shared by every test, every run and every person using the
// shop, so no test reads it as fixed, and no test changes it.
test.describe("a cart's own settings", { tag: "@SV-9" }, () => {
  test("delivery costs €4.99 below the free-delivery line", async ({
    request,
  }) => {
    // Arrange: free delivery from €50.00, for this cart alone
    const cartApi = new CartApi(request);
    await expect(
      await cartApi.setOwnSettings({ freeDeliveryFromCents: 5000 }),
    ).toHaveStatus(200);

    // Act: €22.00 of goods
    const response = await cartApi.add(deskMat.id);

    // Assert
    await expect(response).toHaveStatus(201);
    const cart = await readCart(response);
    expect(cart.price.deliveryCents).toBe(499);
  });

  test("delivery is free from the free-delivery line", async ({
    request,
  }) => {
    // Arrange: free delivery from €20.00, for this cart alone
    const cartApi = new CartApi(request);
    await expect(
      await cartApi.setOwnSettings({ freeDeliveryFromCents: 2000 }),
    ).toHaveStatus(200);

    // Act: €22.00 of goods
    const response = await cartApi.add(deskMat.id);

    // Assert
    await expect(response).toHaveStatus(201);
    const cart = await readCart(response);
    expect(cart.price.deliveryCents).toBe(0);
  });

  test(
    "with the quote switched off, the cart has no quote",
    { tag: "@SV-8" },
    async ({ request }) => {
      // Arrange: the quote's flag off for this cart, and a line in it
      const cartApi = new CartApi(request);
      await expect(
        await cartApi.setOwnSettings({ quoteDownload: false }),
      ).toHaveStatus(200);
      await expect(await cartApi.add(deskMat.id)).toHaveStatus(201);

      // Act
      const response = await cartApi.quote();

      // Assert
      await expect(response).toHaveStatus(404);
    },
  );
});
