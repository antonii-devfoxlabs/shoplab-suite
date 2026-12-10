import { expect } from "../../api/expect.ts";
import { CartApi, readCart } from "../../api/cart-api.ts";
import { settings } from "../../config/settings.ts";
import { deskMat } from "../../domain/products.ts";
import { test } from "../../fixtures/random.ts";

// A cart's own free-delivery line needs the services (SV-9). Build 1.0
// on the web has none, so there this test is skipped.
test.skip(
  settings.SHOPLAB_ENV !== "services",
  "needs the services' settings: run with SHOPLAB_ENV=services",
);

test.describe("the free-delivery line", { tag: "@SV-9" }, () => {
  test("delivery is free from the line, wherever the line is", async ({
    request,
    random,
  }) => {
    // Arrange: a line of this cart's own, anywhere from €10.00 to €100.00.
    // The fixture's seed picks it, so a red run can be made again.
    const line = random.integer(1000, 10_000);
    const cartApi = new CartApi(request);
    await expect(
      await cartApi.setOwnSettings({ freeDeliveryFromCents: line }),
    ).toHaveStatus(200);

    // Act: one Desk Mat, €22.00 of goods
    const response = await cartApi.add(deskMat.id);

    // Assert: free from the line, €4.99 below it (SL-6)
    await expect(response).toHaveStatus(201);
    const cart = await readCart(response);
    const expected = 2200 >= line ? 0 : 499;
    const delivery = cart.price.deliveryCents;
    expect(delivery, `the line is ${line} cents`).toBe(expected);
  });
});
