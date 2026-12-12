import { test } from "@playwright/test";
import { CatalogueGrpc } from "../../api/catalogue-grpc.ts";
import { expect } from "../../api/expect.ts";
import { settings } from "../../config/settings.ts";
import { deskMat } from "../../domain/products.ts";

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
    });
  });

  test("an id under 1 gets INVALID_ARGUMENT", async () => {
    // Act
    const answer = await catalogue.getProduct(0);

    // Assert: gRPC's own status and the server's details, no HTTP status
    expect(answer).toEqual({
      status: "INVALID_ARGUMENT",
      details: "The id must be a positive whole number",
    });
  });
});
