# Ways in: what this suite asks of the shop's developers

A test can check only a state it can reach. When the shop gives it no
way to set up, find or read that state, the test goes round the shop:
it leans on data it did not set up itself, waits a fixed time, or
fakes the shop's answer. A **way in** is something the developers
build so a test can reach a state directly. This file is the suite's
testability contract: the ways in it uses, and the ones it has asked
for (lesson 2.5.8).

## The four kinds

| Kind             | What it does for a test                                     | In this suite                                          |
| ---------------- | ----------------------------------------------------------- | ------------------------------------------------------ |
| Test id          | Names an element no role or label can find                  | `data-testid`, kept by the test-id contract (Module 4) |
| State hook       | Reads or sets one state directly: a status, a mark, a clock | A quote email's job status (SV-10); a cart's own line  |
| Seeding endpoint | Makes data a test needs, which no customer could make       | The services' test door for products (SV-11)           |
| Flag             | Switches a feature on or off for one test, not for the shop | A cart's own quote flag, `quoteDownload` (SV-9)        |

## How to ask for one

A way in is a feature, so it gets a request a developer can build
from. Every request says four things:

1. **The state** the test needs, in the shop's words.
2. **The test it unblocks**, and what that test does today without it.
3. **The smallest shape** that would do: an address, a setting, a mark.
4. **Where it is on**: in test environments only, and how a test proves
   it is off everywhere else.

The request that gave the services their test door:

> - **The state:** a product of the test's own, in a category it picks.
> - **The test:** a category check of the products API. Today it could
>   only lean on Travel Pillow, which the catalogue team can rename or
>   remove any day (lesson 2.5.7).
> - **The shape:** `POST /api/v1/test/products` with a name, a
>   category and a price; 201 with the product.
> - **Where:** only with `TEST_HOOKS=on`. Elsewhere, 404, and a service
>   test that checks it.

## Rules for a door that changes the shop

- **Off unless the environment turns it on.** Production never sets
  `TEST_HOOKS`.
- **Shut, it looks like no door**: 404, as an address no service owns.
- **Its address says it is for tests**: `/api/v1/test/…`.
- **A test proves it is shut**: the services' "is shut unless test
  hooks are on".
- **It acts on what the test owns**: a product of its own, its own
  cart. A door that changes what every test shares, the shop's settings
  or its clock, is a shared thing (`docs/determinism.md`).

## What the suite has, and what it has asked for

| The test needs                         | Kind             | Without it, the test                          | Status                                                    |
| -------------------------------------- | ---------------- | --------------------------------------------- | --------------------------------------------------------- |
| Products of its own, on the services   | Seeding endpoint | Leaned on products it did not set up          | Has: `POST /api/v1/test/products` (SV-11)                 |
| Products of its own, on build 1.0      | Seeding endpoint | Reads Travel Pillow (`tests/ui/catalogue`)    | Asked of the web shop's team                              |
| A cart's own free-delivery line        | State hook       | Changed the shop's copy, which all tests read | Has: `PUT /api/v1/cart/settings` (SV-9)                   |
| A cart's own quote, switched on or off | Flag             | Changed the shop's copy, which all tests read | Has: `PUT /api/v1/cart/settings` (SV-9)                   |
| A quote email's job is done            | State hook       | Waited a fixed time for the inbox             | Has: the job's status (SV-10)                             |
| An order's status at a moment it picks | State hook       | Waits 10 minutes for Shipped (SL-8)           | Asked of the web shop's team: an `x-test-now` header      |
| The page's code is awake               | State hook       | Presses before the page listens               | Asked of the web shop's team: `data-hydrated` on `<html>` |
| One order's row on `/orders`           | Test id          | Found the row by its place in the list        | Has: `orders-order-<id>`                                  |
