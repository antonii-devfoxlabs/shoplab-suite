import { expect, type APIRequestContext } from "@playwright/test";

// The part of the cart API's answer that this file reads
type CartAnswer = {
  cart: {
    lines: CartLine[];
  };
};

type CartLine = {
  itemId: number;
  productId: number;
};

// Puts a product in the cart of the request, through the API, and hands
// back the item id of its line. A test that removes or changes the line
// needs that id.
export async function addToCart(
  request: APIRequestContext,
  productId: number,
  quantity = 1,
): Promise<number> {
  const response = await request.post("/api/v1/cart/items", {
    data: { productId, quantity },
  });
  expect(response.status()).toBe(201);
  const body: CartAnswer = await response.json();
  const lines = body.cart.lines.filter(
    (cartLine) => cartLine.productId === productId,
  );
  return lines[0].itemId;
}
