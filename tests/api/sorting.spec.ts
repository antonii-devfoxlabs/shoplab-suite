import { test } from "@playwright/test";
import { expect } from "../../api/expect.ts";
import { ProductsApi, readProductList } from "../../api/products-api.ts";
import { productsIn } from "../../helpers/catalogue.ts";

// A sort changes the order of a list, never what is on it (SL-3)
test.describe("sorting a category", { tag: "@SL-3" }, () => {
  test("by name keeps the same Stationery products", async ({ request }) => {
    // Arrange: the Stationery products, as the shop lists them
    const stationery = await productsIn(request, "stationery");

    // Act
    const answer = await new ProductsApi(request).sortedIn(
      "stationery",
      "name-asc",
    );

    // Assert: the same products. Both lists are put in one order, by
    // number, so only what is on them is compared.
    await expect(answer).toHaveStatus(200);
    const sorted = (await readProductList(answer)).products;
    const byNumber = (first: { id: number }, second: { id: number }) =>
      first.id - second.id;
    expect(sorted.toSorted(byNumber)).toEqual(stationery.toSorted(byNumber));
  });
});
