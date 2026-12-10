import { test } from "@playwright/test";
import { expect } from "../../api/expect.ts";

test.describe("the products API", { tag: "@SL-3" }, () => {
  test(
    "searching for Desk finds the three desk products",
    { tag: "@smoke" },
    async ({ request }) => {
      // Act
      const response = await request.get("/api/v1/products?search=Desk");

      // Assert
      await expect(response).toHaveStatus(200);
      const body = await response.json();
      expect(body.total).toBe(3);
      expect(body.products[0].name).toBe("Desk Clock");
    },
  );
});
