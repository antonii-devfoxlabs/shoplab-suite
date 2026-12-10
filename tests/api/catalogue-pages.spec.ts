import { expect } from "../../api/expect.ts";
import { ProductsApi, readProductList } from "../../api/products-api.ts";
import { test } from "../../fixtures/random.ts";

test.describe("the catalogue's pages", { tag: "@SL-3" }, () => {
  test(
    "a page of five products holds five products",
    {
      tag: "@quarantine",
      annotation: [
        { type: "owner", description: "Lena" },
        {
          type: "issue",
          description:
            "https://github.com/antonii-devfoxlabs/shoplab-suite/issues/12",
        },
        { type: "until", description: "2026-12-24" },
      ],
    },
    async ({ request, random }) => {
      // Arrange: one page, picked by the fixture's seed. Over many runs,
      // every page of the catalogue gets its turn.
      const productsApi = new ProductsApi(request);
      const { total } = await readProductList(await productsApi.page(1, 5));
      const page = random.integer(1, Math.ceil(total / 5));

      // Act
      const response = await productsApi.page(page, 5);

      // Assert
      await expect(response).toHaveStatus(200);
      const { products } = await readProductList(response);
      expect(products).toHaveLength(5);
    },
  );
});
