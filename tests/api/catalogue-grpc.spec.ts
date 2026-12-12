import { test } from "@playwright/test";
import { CatalogueGrpc } from "../../api/catalogue-grpc.ts";
import { expect } from "../../api/expect.ts";
import { settings } from "../../config/settings.ts";
import { deskMat, seedBox } from "../../domain/products.ts";

const address = settings.SHOPLAB_GRPC_ADDRESS;

// SV-13 of the services: the catalogue over gRPC, as the shop's other
// services call it. Build 1.0 on the web has no gRPC door.
test.describe("the catalogue over gRPC", { tag: "@SV-13" }, () => {
  test.skip(
    address === undefined,
    "needs the services' gRPC door: run with SHOPLAB_ENV=services",
  );

  let catalogue: CatalogueGrpc;

  test.beforeAll(() => {
    catalogue = new CatalogueGrpc(address ?? "");
  });

  test.afterAll(() => {
    catalogue.close();
  });

  test("Desk Mat, with its price in cents", async () => {
    // Act
    const answer = await catalogue.getProduct(deskMat.id);

    // Assert: gRPC's own status first, then the message
    expect(answer.status, answer.details).toBe("OK");
    expect(answer.message).toMatchObject({
      name: deskMat.name,
      priceCents: 2200,
      inStock: true,
    });
  });

  test("Seed Box says it is out of stock", async () => {
    // Act
    const answer = await catalogue.getProduct(seedBox.id);

    // Assert: false, not undefined, even if the server leaves it out
    expect(answer.status, answer.details).toBe("OK");
    expect(answer.message?.inStock).toBe(false);
  });

  test("an id no product has gets NOT_FOUND", async () => {
    // Act
    const answer = await catalogue.getProduct(999);

    // Assert
    expect(answer).toEqual({
      status: "NOT_FOUND",
      details: "No product has this id",
    });
  });
});
