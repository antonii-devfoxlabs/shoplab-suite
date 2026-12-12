import { test } from "@playwright/test";
import amqplib from "amqplib";
import { z } from "zod";
import { expect } from "./expect.ts";

// The event the shop publishes when an order is placed (the services
// only, SV-14): the fields the suite reads
const orderPlacedSchema = z.object({
  type: z.literal("order.placed"),
  orderId: z.number(),
  fullName: z.string(),
  totalCents: z.number(),
  lines: z.array(z.object({ productName: z.string(), quantity: z.number() })),
});

export type OrderPlaced = z.infer<typeof orderPlacedSchema>;

// Everything one listener has heard, in the order it arrived. A message
// arrives outside any test step, and an error thrown there stops the
// whole run. So a message that is not an order event, or not JSON at
// all, is kept as a problem instead.
export class Heard {
  readonly events: OrderPlaced[] = [];
  readonly problems: string[] = [];

  hear(text: string) {
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch {
      this.problems.push(text);
      return;
    }
    const read = orderPlacedSchema.safeParse(value);
    if (read.success) {
      this.events.push(read.data);
    } else {
      this.problems.push(text);
    }
  }
}

export type Listener = { heard: Heard; close(): Promise<void> };

// The order feed: a WebSocket the shop sends each new order to. It
// sends nothing again, so this waits until the connection is open:
// only then may the test act.
export async function listenToOrderFeed(url: string): Promise<Listener> {
  const heard = new Heard();
  const socket = new WebSocket(url);
  socket.addEventListener("message", (message) => {
    heard.hear(String(message.data));
  });
  await new Promise<void>((resolve, reject) => {
    socket.addEventListener("open", () => resolve());
    socket.addEventListener("error", () =>
      reject(new Error(`The order feed did not open: ${url}`)),
    );
  });
  return { heard, close: async () => socket.close() };
}

// The broker: a queue of this test's own, bound to order.placed on the
// shop's exchange. The broker names it, puts a copy of every new order's
// event in it, and deletes it when the connection closes. Never listen
// on a queue another service reads: the test would take its messages.
export async function listenToOrderEvents(url: string): Promise<Listener> {
  const heard = new Heard();
  const connection = await amqplib.connect(url);
  const channel = await connection.createChannel();
  const { queue } = await channel.assertQueue("", { exclusive: true });
  await channel.bindQueue(queue, "shoplab.events", "order.placed");
  await channel.consume(
    queue,
    (message) => {
      if (message !== null) heard.hear(message.content.toString());
    },
    { noAck: true },
  );
  return { heard, close: () => connection.close() };
}

// Waits until the event of this order has arrived, and hands it back.
// SV-14 promises it within 5 seconds of the order, so that is how
// long it waits: no longer, and never a fixed time.
export async function eventOfOrder(
  heard: Heard,
  orderId: number,
): Promise<OrderPlaced> {
  return test.step(`wait for order ${orderId}'s event`, async () => {
    const find = () =>
      heard.events.find((event) => event.orderId === orderId);
    await expect
      .poll(find, {
        message: `order ${orderId}'s event arrives within 5 s (SV-14)`,
        timeout: 5_000,
      })
      .toBeDefined();
    expect(heard.problems, "messages that are not order events").toEqual([]);
    return find() as OrderPlaced;
  });
}
