import { test } from "@playwright/test";
import { expect } from "../../api/expect.ts";
import { ProductsApi, readProductList } from "../../api/products-api.ts";
import { makeProduct } from "../../api/test-door-api.ts";
import { settings } from "../../config/settings.ts";
import { deskMat } from "../../domain/products.ts";

// Each check reads a promise of SL-3, never what the catalogue happens to
// hold today: a new product is not a defect (lesson 2.5.7)
test.describe("the products API", { tag: "@SL-3" }, () => {
  test(
    "searching for Desk finds only products with Desk in the name",
    { tag: "@smoke" },
    async ({ request }) => {
      // Act
      const response = await new ProductsApi(request).search("Desk");

      // Assert: a product we know is there, and none without the word
      await expect(response).toHaveStatus(200);
      const list = await readProductList(response);
      const names = list.products.map((product) => product.name);
      expect(names).toContain(deskMat.name);
      for (const name of names) {
        expect(name, "every product found has Desk in its name").toMatch(
          /desk/i,
        );
      }
    },
  );

  test("search results come in name order, A to Z", async ({ request }) => {
    // Act
    const response = await new ProductsApi(request).search("Desk");

    // Assert: the order SL-3 promises, whatever the names are
    await expect(response).toHaveStatus(200);
    const list = await readProductList(response);
    const names = list.products.map((product) => product.name);
    expect(names).toEqual(
      names.toSorted((first, second) => first.localeCompare(second, "en")),
    );
  });
});

// Data the test makes itself, through the services' test door (SV-11).
// Build 1.0 on the web has no such door: there these tests are skipped.
test.describe("products the test made", { tag: "@SL-3" }, () => {
  test.skip(
    settings.SHOPLAB_ENV !== "services",
    "needs the services' test door: run with SHOPLAB_ENV=services",
  );

  test("choosing Travel lists only the Travel Kit it made", async ({
    request,
  }) => {
    // Arrange: two products of its own, with a word no other product has
    const word = crypto.randomUUID().slice(0, 8);
    const travelKit = await makeProduct(request, {
      name: `Travel Kit ${word}`,
      category: "travel",
      price: 12.5,
    });
    await makeProduct(request, {
      name: `Garden Kit ${word}`,
      category: "garden",
      price: 7,
    });

    // Act
    const response = await new ProductsApi(request).searchIn("travel", word);

    // Assert: the test made every product the word can find, so it may
    // check the whole list
    await expect(response).toHaveStatus(200);
    const list = await readProductList(response);
    const names = list.products.map((product) => product.name);
    expect(names).toEqual([travelKit.name]);
  });
});
