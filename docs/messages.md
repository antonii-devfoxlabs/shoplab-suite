# Messages that arrive later

An order placed in ShopLab's services sends one more thing besides its
answer: an `order.placed` event (shoplab-services, SV-14). The orders
service publishes it to RabbitMQ, a message broker, on the topic
exchange `shoplab.events`, and shows it to everyone on the order feed,
a WebSocket at `ws://localhost:3578/api/v1/orders/feed`. Build 1.0 on
the web has neither, so these tests run only with
`SHOPLAB_ENV=services`.

| Where            | Setting                  | Value in `config/services.env`           |
| ---------------- | ------------------------ | ---------------------------------------- |
| The queue broker | `SHOPLAB_EVENTS_URL`     | `amqp://shoplab:shoplab@localhost:3579`  |
| The order feed   | `SHOPLAB_ORDER_FEED_URL` | `ws://localhost:3578/api/v1/orders/feed` |

The tests are in `tests/api/order-events.spec.ts`; the listeners in
`api/order-events.ts`; the fixtures that start and close them in
`fixtures/order-events.ts`.

## The four rules

1. **Listen before you act.** Neither the feed nor the queue sends a
   message again to someone who arrives late, and the event can arrive
   before the HTTP answer does. A fixture starts the listener before the
   test's first line, so a test cannot get this wrong.
2. **Match by id, wait for the promise.** Other tests place orders at
   the same time, so a test looks for its own order's id.
   `eventOfOrder` polls for it up to 5 seconds, the shop's promise in
   SV-14, never a fixed sleep.
3. **"Never" needs a marker.** Silence proves nothing: the event may
   still be on its way. A test that checks an order published nothing
   places a second order after it, waits for that order's event, then
   checks. The orders service publishes in order, so an event of the
   first would have come before the marker's.
4. **A queue of the test's own.** The test binds a new, exclusive queue
   to the exchange; the broker copies each event into every bound
   queue. It never reads another service's queue: two readers of one
   queue share its messages, so the test would take the warehouse's
   events away from it.

## Running them

```bash
SHOPLAB_URL=http://localhost:3570 SHOPLAB_ENV=services npx playwright test tests/api/order-events.spec.ts
```

The services must be running (`docker compose up --build --wait` in
shoplab-services). The pipeline's `services` job runs them with the rest
of `tests/api`, against the services at a pinned commit.
