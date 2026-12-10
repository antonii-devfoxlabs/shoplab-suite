import { readFileSync } from "node:fs";
import { test } from "@playwright/test";
import { expect } from "../../api/expect.ts";
import { CartApi, readCart, type ListFile } from "../../api/cart-api.ts";
import { settings } from "../../config/settings.ts";
import {
  cableOrganizer,
  deskMat,
  type Product,
} from "../../domain/products.ts";
import { pdfText } from "../../helpers/pdf-text.ts";

// The services take a shopping list and hand back a quote
// (shoplab-services, SV-7 and SV-8). Build 1.0 on the web has neither,
// so there these tests are skipped.
test.skip(
  settings.SHOPLAB_ENV !== "services",
  "needs the services' files: run with SHOPLAB_ENV=services",
);

// A shopping list made in the test, from the test's own lines: what it
// says is the point, so the test shows it
function shoppingList(lines: [Product, number][]): ListFile {
  const rows = lines.map(
    ([product, quantity]) => `${product.id},${quantity}`,
  );
  return {
    name: "shopping-list.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(["productId,quantity", ...rows].join("\n")),
  };
}

// A file a spreadsheet program saved, kept in test-data as it was saved:
// its bytes are the point, and nobody types them by hand
function savedFile(name: string): ListFile {
  return {
    name,
    mimeType: "text/csv",
    buffer: readFileSync(`${import.meta.dirname}/../../test-data/${name}`),
  };
}

test.describe("files: a shopping list and a quote", () => {
  test(
    "a shopping list fills the cart",
    { tag: "@SV-7" },
    async ({ request }) => {
      const list = shoppingList([
        [deskMat, 3],
        [cableOrganizer, 4],
      ]);

      const response = await new CartApi(request).uploadList(list);

      await expect(response).toHaveStatus(201);
      const cart = await readCart(response);
      // SV-7 promises no order of the lines, so sort them by a key of the
      // test's own choice before comparing (lesson 2.5.4)
      const lines = cart.lines.toSorted(
        (first, second) => first.productId - second.productId,
      );
      expect(lines).toMatchObject([
        { productName: "Cable Organizer", quantity: 4 },
        { productName: "Desk Mat", quantity: 3 },
      ]);
    },
  );

  test(
    "a list saved by a spreadsheet fills the cart too",
    { tag: "@SV-7" },
    async ({ request }) => {
      const list = savedFile("office-list-from-a-spreadsheet.csv");

      const response = await new CartApi(request).uploadList(list);

      await expect(response).toHaveStatus(201);
      const cart = await readCart(response);
      expect(cart.itemCount).toBe(7);
    },
  );

  test(
    "a list over 100 kB is refused",
    { tag: "@SV-7" },
    async ({ request }) => {
      // One byte over the limit, made here: a large file stays out of the
      // repository
      const list = {
        name: "too-big.csv",
        mimeType: "text/csv",
        buffer: Buffer.alloc(100_001),
      };

      const response = await new CartApi(request).uploadList(list);

      await expect(response).toHaveStatus(413);
    },
  );

  test(
    "the quote lists each line and the total",
    { tag: "@SV-8" },
    async ({ request }) => {
      // Arrange: the quote switched on for this cart, whatever the shop's
      // flag says, and two lines in the cart
      const cartApi = new CartApi(request);
      await expect(
        await cartApi.setOwnSettings({ quoteDownload: true }),
      ).toHaveStatus(200);
      const list = shoppingList([
        [deskMat, 3],
        [cableOrganizer, 4],
      ]);
      await expect(await cartApi.uploadList(list)).toHaveStatus(201);

      // Act
      const response = await cartApi.quote();

      // Assert: a PDF file came, and it says what this cart holds
      await expect(response).toHaveStatus(200);
      expect(response.headers()["content-type"]).toBe("application/pdf");
      const quote = await response.body();
      await test.info().attach("quote", {
        body: quote,
        contentType: "application/pdf",
      });
      const text = await pdfText(quote);
      expect(text).toContain("3 × Desk Mat, €22.00 each: €66.00");
      expect(text).toContain("4 × Cable Organizer, €9.99 each: €39.96");
      expect(text).toContain("Total: €105.96");
    },
  );
});
