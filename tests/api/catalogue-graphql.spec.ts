import { test } from "@playwright/test";
import { z } from "zod";
import {
  CatalogueGraphql,
  readData,
  readErrors,
} from "../../api/catalogue-graphql.ts";
import { expect } from "../../api/expect.ts";
import { settings } from "../../config/settings.ts";
import { deskMat } from "../../domain/products.ts";

// SV-12 of the services: the catalogue in GraphQL. Build 1.0 on the web
// has no GraphQL door: there these tests are skipped.
test.describe("the catalogue in GraphQL", { tag: "@SV-12" }, () => {
  test.skip(
    settings.SHOPLAB_ENV !== "services",
    "needs the services' GraphQL door: run with SHOPLAB_ENV=services",
  );

  test("a product, with only the fields the query names", async ({
    request,
  }) => {
    // Act
    const response = await new CatalogueGraphql(request).ask(
      "query ($id: ID!) { product(id: $id) { name price } }",
      { id: String(deskMat.id) },
    );

    // Assert: a 200 says only that the shop could read the question.
    // The shop sends just the two fields, so the schema may be strict
    await expect(response).toHaveStatus(200);
    const data = await readData(
      response,
      z.object({
        product: z.strictObject({ name: z.string(), price: z.number() }),
      }),
    );
    expect(data.product).toEqual({ name: deskMat.name, price: 22 });
  });

  test("a limit over 50 is refused in errors, with a 200", async ({
    request,
  }) => {
    // Act
    const response = await new CatalogueGraphql(request).ask(
      "{ products(limit: 100) { total } }",
    );

    // Assert: the refusal is in the body, at the field it is about
    await expect(response).toHaveStatus(200);
    const errors = await readErrors(response);
    expect(errors).toEqual([
      expect.objectContaining({
        message: "limit must be a whole number from 1 to 50",
        path: ["products"],
      }),
    ]);
  });
});
