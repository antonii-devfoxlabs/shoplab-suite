import { test, type APIRequestContext } from "@playwright/test";
import { CartApi, readCart } from "../api/cart-api.ts";
import { expect } from "../api/expect.ts";
import { type Product } from "../domain/products.ts";

// Puts a product in the cart of the request, through the API, and hands
// back the item id of its line. A test that removes or changes the line
// needs that id.
export async function addToCart(
  request: APIRequestContext,
  product: Product,
  quantity = 1,
): Promise<number> {
  return test.step(`add ${quantity} × ${product.name} to the cart`, async () => {
    const response = await new CartApi(request).add(product.id, quantity);
    await expect(response).toHaveStatus(201);
    const cart = await readCart(response);
    const lines = cart.lines.filter(
      (cartLine) => cartLine.productId === product.id,
    );
    return lines[0].itemId;
  });
}

// Removes every line from the cart of the request, through the API, so
// a test starts from an empty cart
export async function emptyCart(request: APIRequestContext) {
  await test.step("empty the cart", async () => {
    const cartApi = new CartApi(request);
    const cart = await readCart(await cartApi.read());
    for (const line of cart.lines) {
      await expect(await cartApi.remove(line.itemId)).toHaveStatus(200);
    }
  });
}
