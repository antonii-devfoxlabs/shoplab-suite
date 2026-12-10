import { test } from "@playwright/test";
import { expect } from "../../api/expect.ts";
import { ProductsApi, readProductList } from "../../api/products-api.ts";

test.describe("the products API", { tag: "@SL-3" }, () => {
  test(
    "searching for Desk finds the three desk products",
    { tag: "@smoke" },
    async ({ request }) => {
      // Act
      const response = await new ProductsApi(request).search("Desk");

      // Assert
      await expect(response).toHaveStatus(200);
      const list = await readProductList(response);
      expect(list.total).toBe(3);
      expect(list.products[0].name).toBe("Desk Clock");
    },
  );
});
