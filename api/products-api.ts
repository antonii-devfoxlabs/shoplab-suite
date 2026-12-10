import { type APIRequestContext, type APIResponse } from "@playwright/test";
import { z } from "zod";

// One product of a list, as the products API sends it: the fields the
// suite reads. A field the shop adds passes; a field missing, or of
// another type, stops the test where the answer is read.
const listedProductSchema = z.object({
  id: z.number(),
  name: z.string(),
});

export type ListedProduct = z.infer<typeof listedProductSchema>;

// A page of products, and how many match on all pages together
const productListSchema = z.object({
  products: z.array(listedProductSchema),
  total: z.number(),
});

export type ProductList = z.infer<typeof productListSchema>;

// Reads a page of products out of an answer, and checks its shape
export async function readProductList(
  response: APIResponse,
): Promise<ProductList> {
  return productListSchema.parse(await response.json());
}

// The products API: its paths. It needs no sign-in. Each method hands
// back the answer; the test checks its status.
export class ProductsApi {
  readonly request: APIRequestContext;

  constructor(request: APIRequestContext) {
    this.request = request;
  }

  async search(words: string) {
    return this.request.get("/api/v1/products", {
      params: { search: words },
    });
  }

  // The same search, in one category only
  async searchIn(category: string, words: string) {
    return this.request.get("/api/v1/products", {
      params: { search: words, category },
    });
  }

  // One page of the whole catalogue, with `limit` products a page
  async page(page: number, limit: number) {
    return this.request.get("/api/v1/products", {
      params: { page, limit },
    });
  }

  // One category's products, in the order a sort names: name-asc,
  // price-asc or price-desc
  async sortedIn(category: string, sort: string) {
    return this.request.get("/api/v1/products", {
      params: { category, sort },
    });
  }
}
