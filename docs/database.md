# Reading the shop's database

An order placed in ShopLab's services is stored in Postgres, in the
tables `orders` and `order_items`, with the columns ShopLab documents
on `/docs/database` (shoplab-services, SV-14). The services offer no
way to read an order back, so a test that wants to know what was
stored reads the row (lesson 2.9.12).

| Where        | Setting                | Value in `config/services.env`                                    |
| ------------ | ---------------------- | ----------------------------------------------------------------- |
| The database | `SHOPLAB_DATABASE_URL` | `postgres://shoplab_reader:shoplab_reader@localhost:3580/shoplab` |

The tests are in `tests/api/order-rows.spec.ts`, which checks the row
against the answer, and `tests/api/order-event-and-row.spec.ts`, which
checks the order's event and its row against each other. The queries are in
`database/order-rows.ts`; the fixture that opens and closes the
connection in `fixtures/order-rows.ts`. Build 1.0 on the web gives the
suite no database address, so the tests run only with
`SHOPLAB_ENV=services`.

## When to read the row, and when not to

Ask the door first. Read the row only for what no door shows, and
never write it.

| What a test wants to know                  | Where to check it                       |
| ------------------------------------------ | --------------------------------------- |
| What the customer is told or shown         | The API or the page, never the database |
| What was stored, when no door shows it     | The row                                 |
| That an order outlives a restart           | The row                                 |
| How the shop stores it (column names, ids) | Nowhere: it is the shop's own business  |

## The rules for reading it

1. **Read as a reader.** `shoplab_reader` can read every table and
   change none (SV-15 of the services). A test never inserts, updates
   or deletes: data is made through the product (lesson 2.4.1).
2. **Find your own row by a value of your own.** The test gives its
   order a name nobody else has and checks it in the row. An id alone
   can match another order's row.
3. **Check the columns a promise names.** `/docs/database` says what
   each column means. A column the documents do not name is the shop's
   to rename.
4. **Read when the shop says it is done.** The orders service answers
   201 after the order is saved, so the row is there by then. A shop
   that writes later is waited for as long as it promises (lesson
   2.5.3).

## What it measured

On 12 December 2026, with the orders service started without
`DATABASE_URL` (it then keeps orders in memory and says so in its log):
`tests/api/order-events.spec.ts` passed, 4 of 4, and the orders table
did not grow. `tests/api/order-rows.spec.ts` failed: the row with the
answer's id belonged to an earlier order. A check that only counted
rows with that id passed.
