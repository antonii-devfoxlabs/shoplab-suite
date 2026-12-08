import { test, expect } from "@playwright/test";
import { readError } from "../../api/api-error.ts";
import { CartApi, readCart } from "../../api/cart-api.ts";
import { addToCart } from "../../helpers/cart.ts";

test.describe("the cart API", { tag: "@SL-4" }, () => {
  test(
    "adding Desk Mat puts one item in the cart",
    { tag: "@smoke" },
    async ({ request }) => {
      const cartApi = new CartApi(request);

      // Act
      const response = await cartApi.add(11);

      // Assert
      expect(response.status()).toBe(201);
      expect(response.headers()["content-type"]).toBe("application/json");
      const cart = await readCart(response);
      expect(cart.lines).toMatchObject([
        { productId: 11, productName: "Desk Mat", quantity: 1 },
      ]);
      expect(cart.itemCount).toBe(1);

      // Clean up
      const removed = await cartApi.remove(cart.lines[0].itemId);
      expect(removed.status()).toBe(200);
    },
  );

  test("changing the Desk Mat line to 3 makes three items", async ({
    request,
  }) => {
    // Arrange
    const cartApi = new CartApi(request);
    const itemId = await addToCart(request, 11);

    // Act
    const response = await cartApi.changeQuantity(itemId, 3);

    // Assert
    expect(response.status()).toBe(200);
    const cart = await readCart(response);
    expect(cart.itemCount).toBe(3);

    // Clean up
    const removed = await cartApi.remove(itemId);
    expect(removed.status()).toBe(200);
  });

  test("removing the Desk Mat line empties the cart", async ({ request }) => {
    // Arrange
    const cartApi = new CartApi(request);
    const itemId = await addToCart(request, 11);

    // Act
    const response = await cartApi.remove(itemId);

    // Assert
    expect(response.status()).toBe(200);
    const cart = await readCart(response);
    expect(cart.itemCount).toBe(0);
  });

  test(
    "a product out of stock is refused",
    { tag: "@SL-3" },
    async ({ request }) => {
      const cartApi = new CartApi(request);

      // Act
      const response = await cartApi.add(21);

      // Assert
      expect(response.status()).toBe(409);
      const error = await readError(response);
      expect(error.code).toBe("out_of_stock");
      const cart = await readCart(await cartApi.read());
      expect(cart.itemCount).toBe(0);
    },
  );
});
