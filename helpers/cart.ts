import { expect, type APIRequestContext } from "@playwright/test";
import { CartApi, readCart } from "../api/cart-api.ts";

// Puts a product in the cart of the request, through the API, and hands
// back the item id of its line. A test that removes or changes the line
// needs that id.
export async function addToCart(
  request: APIRequestContext,
  productId: number,
  quantity = 1,
): Promise<number> {
  const response = await new CartApi(request).add(productId, quantity);
  expect(response.status()).toBe(201);
  const cart = await readCart(response);
  const lines = cart.lines.filter(
    (cartLine) => cartLine.productId === productId,
  );
  return lines[0].itemId;
}
