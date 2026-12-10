import { test } from "@playwright/test";
import { expect } from "../../api/expect.ts";
import { readError } from "../../api/api-error.ts";
import { CartApi, readCart } from "../../api/cart-api.ts";
import { deskMat, seedBox } from "../../domain/products.ts";
import { addToCart } from "../../helpers/cart.ts";

test.describe("the cart API", { tag: "@SL-4" }, () => {
  test(
    "adding Desk Mat puts one item in the cart",
    { tag: "@smoke" },
    async ({ request }) => {
      const cartApi = new CartApi(request);

      // Act
      const response = await cartApi.add(deskMat.id);

      // Assert
      await expect(response).toHaveStatus(201);
      expect(response.headers()["content-type"]).toBe("application/json");
      const cart = await readCart(response);
      expect(cart.lines).toMatchObject([
        { productId: 11, productName: "Desk Mat", quantity: 1 },
      ]);
      expect(cart.itemCount).toBe(1);

      // Clean up
      const removed = await cartApi.remove(cart.lines[0].itemId);
      await expect(removed).toHaveStatus(200);
    },
  );

  test("changing the Desk Mat line to 3 makes three items", async ({
    request,
  }) => {
    // Arrange
    const cartApi = new CartApi(request);
    const itemId = await addToCart(request, deskMat);

    // Act
    const response = await cartApi.changeQuantity(itemId, 3);

    // Assert
    await expect(response).toHaveStatus(200);
    const cart = await readCart(response);
    expect(cart.itemCount).toBe(3);

    // Clean up
    const removed = await cartApi.remove(itemId);
    await expect(removed).toHaveStatus(200);
  });

  test("removing the Desk Mat line empties the cart", async ({ request }) => {
    // Arrange
    const cartApi = new CartApi(request);
    const itemId = await addToCart(request, deskMat);

    // Act
    const response = await cartApi.remove(itemId);

    // Assert
    await expect(response).toHaveStatus(200);
    const cart = await readCart(response);
    expect(cart.itemCount).toBe(0);
  });

  test(
    "a product out of stock is refused",
    { tag: "@SL-3" },
    async ({ request }) => {
      const cartApi = new CartApi(request);

      // Act
      const response = await cartApi.add(seedBox.id);

      // Assert
      await expect(response).toHaveStatus(409);
      const error = await readError(response);
      expect(error.code).toBe("out_of_stock");
      const cart = await readCart(await cartApi.read());
      expect(cart.itemCount).toBe(0);
    },
  );
});
