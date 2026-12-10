import { test, type APIRequestContext } from "@playwright/test";
import { z } from "zod";
import { expect } from "./expect.ts";

// What a test asks the test door to make: a product, its price in euros
export type ProductToMake = {
  name: string;
  category: "kitchen" | "desk" | "garden" | "travel" | "stationery";
  price: number;
  inStock?: boolean;
};

// The product the door made, as the products API shows it: the fields
// the suite reads
const madeProductSchema = z.object({
  id: z.number(),
  name: z.string(),
  category: z.string(),
  price: z.number(),
});

export type MadeProduct = z.infer<typeof madeProductSchema>;

// The services' test door (SV-11, lesson 2.5.8): data no customer could
// make, for one test. Only a test environment opens it; anywhere else,
// production too, its address answers 404.
export async function makeProduct(
  request: APIRequestContext,
  product: ProductToMake,
): Promise<MadeProduct> {
  return test.step(`make ${product.name} through the test door`, async () => {
    const response = await request.post("/api/v1/test/products", {
      data: product,
    });
    await expect(response).toHaveStatus(201);
    return madeProductSchema.parse(await response.json());
  });
}
