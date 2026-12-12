import { test } from "@playwright/test";
import pg from "pg";
import { z } from "zod";

// One row of the orders table, with the columns ShopLab documents on
// /docs/database that the suite reads
const orderRowSchema = z.object({
  id: z.number(),
  status: z.string(),
  delivery_method: z.string(),
  full_name: z.string(),
  total_cents: z.number(),
  // pg hands back a timestamptz as a JavaScript Date
  placed_at: z.date(),
});

// One row of order_items: one line of an order
const itemRowSchema = z.object({
  product_name: z.string(),
  unit_price_cents: z.number(),
  quantity: z.number(),
});

export type OrderRow = z.infer<typeof orderRowSchema>;
export type ItemRow = z.infer<typeof itemRowSchema>;

// What the orders service stored for an order, read in its database.
// Connect as a role that can read and change nothing (SV-15 of the
// services). Each query names its columns and passes values as $1,
// never glued into the SQL text.
export class OrderRows {
  readonly pool: pg.Pool;

  constructor(url: string) {
    this.pool = new pg.Pool({ connectionString: url });
  }

  // The rows with this id: a list, so "no row" shows as [] in a failure
  async order(orderId: number): Promise<OrderRow[]> {
    return test.step(`read order ${orderId}'s row`, async () => {
      const result = await this.pool.query(
        `select id, status, delivery_method, full_name, total_cents,
                placed_at
         from orders where id = $1`,
        [orderId],
      );
      return z.array(orderRowSchema).parse(result.rows);
    });
  }

  // The order's lines, in the order they were saved
  async items(orderId: number): Promise<ItemRow[]> {
    return test.step(`read order ${orderId}'s lines`, async () => {
      const result = await this.pool.query(
        `select product_name, unit_price_cents, quantity
         from order_items where order_id = $1 order by id`,
        [orderId],
      );
      return z.array(itemRowSchema).parse(result.rows);
    });
  }

  async close() {
    await this.pool.end();
  }
}
