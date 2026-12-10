import { type APIRequestContext, type APIResponse } from "@playwright/test";
import { z } from "zod";

// What the checkout sends to place an order. The suite builds it, so
// a type is enough: TypeScript checks every place that makes one.
export type OrderRequest = {
  deliveryMethod: string;
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  postcode: string;
  idempotencyKey: string;
};

// One order, as the orders API sends it: the fields the suite reads
const orderSchema = z.object({
  id: z.number(),
  status: z.string(),
  // A moment in UTC, as 2026-12-10T05:08:22.098Z (/docs/database): the
  // day it falls on depends on the time zone of whoever reads it
  placedAt: z.iso.datetime(),
  canCancel: z.boolean(),
  deliveryMethod: z.string(),
  fullName: z.string(),
  phone: z.string(),
  addressLine: z.string().nullable(),
  lines: z.array(
    z.object({
      productName: z.string(),
      quantity: z.number(),
    }),
  ),
});

export type Order = z.infer<typeof orderSchema>;

// Reads one order out of an answer, and checks its shape
export async function readOrder(response: APIResponse): Promise<Order> {
  const body = z.object({ order: orderSchema }).parse(await response.json());
  return body.order;
}

// Reads the list of orders out of an answer, and checks its shape
export async function readOrders(response: APIResponse): Promise<Order[]> {
  const body = z
    .object({ orders: z.array(orderSchema) })
    .parse(await response.json());
  return body.orders;
}

// The orders API of the signed-in customer: its paths, and the request
// each change sends. Each method hands back the answer.
export class OrdersApi {
  readonly request: APIRequestContext;

  constructor(request: APIRequestContext) {
    this.request = request;
  }

  async list() {
    return this.request.get("/api/v1/orders");
  }

  async read(orderId: number) {
    return this.request.get(`/api/v1/orders/${orderId}`);
  }

  async place(details: OrderRequest) {
    return this.request.post("/api/v1/orders", { data: details });
  }

  async cancel(orderId: number) {
    return this.request.post(`/api/v1/orders/${orderId}/cancel`);
  }
}
