import { test } from "@playwright/test";
import { expect } from "../../api/expect.ts";
import { CartApi, readCart } from "../../api/cart-api.ts";
import { settings } from "../../config/settings.ts";
import { cableOrganizer, deskMat } from "../../domain/products.ts";

// Two tabs of one visitor change one cart at the same time. The race is
// in the services' cart, and its repair too (lesson 2.6.9)
test.skip(
  settings.SHOPLAB_ENV !== "services",
  "needs the services: run with SHOPLAB_ENV=services",
);

test.describe("the cart API", { tag: "@SL-4" }, () => {
  test("two products added at once both stay in the cart", async ({
    request,
  }) => {
    // Arrange: a cart of its own, so both requests send its cookie
    const cartApi = new CartApi(request);
    await expect(await cartApi.read()).toHaveStatus(200);

    // Act: two tabs, each adds a product, neither waits for the other
    const [deskMatAnswer, organizerAnswer] = await Promise.all([
      cartApi.add(deskMat.id),
      cartApi.add(cableOrganizer.id),
    ]);

    // Assert: the shop said yes to both, so the cart holds both
    await expect(deskMatAnswer).toHaveStatus(201);
    await expect(organizerAnswer).toHaveStatus(201);
    const cart = await readCart(await cartApi.read());
    const names = cart.lines.map((line) => line.productName);
    expect(names.toSorted()).toEqual(["Cable Organizer", "Desk Mat"]);
  });
});
