import { expect } from "../../api/expect.ts";
import { CartApi, readCart } from "../../api/cart-api.ts";
import { ProductsApi, readProductList } from "../../api/products-api.ts";
import { seedBox } from "../../domain/products.ts";
import { test } from "../../fixtures/random.ts";

test.describe("the Garden category", { tag: "@SL-4" }, () => {
  test("any two Garden products in stock make a cart of two lines", async ({
    request,
    random,
  }) => {
    // Arrange: two different Garden products, picked by the fixture's
    // seed, so a red run can be made again. The pick is only from the
    // products a cart takes: Seed Box is out of stock.
    const { products } = await readProductList(
      await new ProductsApi(request).searchIn("garden", ""),
    );
    const inStock = products.filter((product) => product.id !== seedBox.id);
    const count = inStock.length;
    const first = random.integer(0, count - 1);
    const second = (first + random.integer(1, count - 1)) % count;
    const cartApi = new CartApi(request);

    // Act
    await expect(await cartApi.add(inStock[first].id)).toHaveStatus(201);
    const response = await cartApi.add(inStock[second].id);

    // Assert
    await expect(response).toHaveStatus(201);
    const cart = await readCart(response);
    expect(cart.lines).toHaveLength(2);
  });
});
