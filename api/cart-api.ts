import { type APIRequestContext, type APIResponse } from "@playwright/test";
import { z } from "zod";

// One line of the cart, as the cart API sends it: the fields the suite
// reads. A field the shop adds passes; a field missing, or of another
// type, stops the test where the answer is read.
const cartLineSchema = z.object({
  itemId: z.number(),
  productId: z.number(),
  productName: z.string(),
  quantity: z.number(),
});

const cartSchema = z.object({
  lines: z.array(cartLineSchema),
  itemCount: z.number(),
  price: z.object({ deliveryCents: z.number() }),
});

// The types the tests are checked with, made from the schemas, so the
// two can never say different things
export type CartLine = z.infer<typeof cartLineSchema>;
export type Cart = z.infer<typeof cartSchema>;

// The shop's settings a cart may hold its own value of (the services
// only, SV-9). A setting left out keeps the shop's value.
export type CartSettings = {
  freeDeliveryFromCents?: number;
  quoteDownload?: boolean;
};

// A file the test sends: its name, its type, and its bytes
export type ListFile = { name: string; mimeType: string; buffer: Buffer };

// Reads the cart out of an answer of the cart API, and checks its shape
export async function readCart(response: APIResponse): Promise<Cart> {
  const body = z.object({ cart: cartSchema }).parse(await response.json());
  return body.cart;
}

// The cart API: its paths, and the request each change sends. Each
// method hands back the answer; the test checks its status.
export class CartApi {
  readonly request: APIRequestContext;

  constructor(request: APIRequestContext) {
    this.request = request;
  }

  async read() {
    return this.request.get("/api/v1/cart");
  }

  async add(productId: number, quantity = 1) {
    return this.request.post("/api/v1/cart/items", {
      data: { productId, quantity },
    });
  }

  async changeQuantity(itemId: number, quantity: number) {
    return this.request.patch(`/api/v1/cart/items/${itemId}`, {
      data: { quantity },
    });
  }

  async remove(itemId: number) {
    return this.request.delete(`/api/v1/cart/items/${itemId}`);
  }

  // Sends a shopping list as the field "list" of a form, as a browser
  // sends a file (the services only, SV-7)
  async uploadList(list: ListFile) {
    return this.request.post("/api/v1/cart/list", {
      multipart: { list },
    });
  }

  // Gives this cart its own value of a shop setting. Only this cart sees
  // it. The shop's copy, which other carts read, does not change. Only
  // the services have this address (SV-9).
  async setOwnSettings(ownSettings: CartSettings) {
    return this.request.put("/api/v1/cart/settings", { data: ownSettings });
  }

  // The cart as a PDF file: the answer's body is the file's bytes (the
  // services only, SV-8)
  async quote() {
    return this.request.get("/api/v1/cart/quote");
  }

  // Asks the cart to email its quote (the services only, SV-10). The
  // cart answers 202 at once, and a job sends the email later. The
  // answer's location header is the address of the job's status.
  async emailQuote(email: string) {
    return this.request.post("/api/v1/cart/quote-emails", {
      data: { email },
    });
  }
}
