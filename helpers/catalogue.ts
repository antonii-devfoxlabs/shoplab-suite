import { test, type APIRequestContext } from "@playwright/test";
import { expect } from "../api/expect.ts";
import {
  ProductsApi,
  readProductList,
  type ListedProduct,
} from "../api/products-api.ts";

// The categories this worker has read, each with its products. The
// catalogue does not change while the suite runs, so a worker reads a
// category once and keeps it: one request, not one in every test.
// Every test of the worker gets the same list, so the list is
// read-only: a test that sorts or changes it does not compile.
const categories = new Map<string, readonly ListedProduct[]>();

// The products of one category, as the products API lists them
export async function productsIn(
  request: APIRequestContext,
  category: string,
): Promise<readonly ListedProduct[]> {
  const kept = categories.get(category);
  if (kept) {
    return kept;
  }
  return test.step(`read the ${category} products`, async () => {
    const answer = await new ProductsApi(request).searchIn(category, "");
    await expect(answer).toHaveStatus(200);
    const { products } = await readProductList(answer);
    categories.set(category, products);
    return products;
  });
}
