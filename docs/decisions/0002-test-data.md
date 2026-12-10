# 2. Where the test data comes from

- Status: accepted, 10 December 2026 (lesson 2.4.1)

## Context

- **The shop's data.** Build 1.0 has 37 products in five categories.
  The shop made them itself, and no request changes them. Customers,
  carts and orders are made through the API, each in well under a
  second on a local shop.
- **The shop is shared.** The suite tests ShopLab on the web, where
  other learners have accounts too. Every customer the suite signs up
  stays there.
- **CI.** On every push, CI runs the suite against that shop. It signs
  nobody up unless the repository allows it. Without an account pool,
  27 of the 52 tests are skipped there: the setup, every test that
  makes a customer, and the 2 account tests that need the setup's
  customer.
- **The services.** `shoplab-services` runs on your computer, and the
  cart keeps its carts in a Postgres database in a container. A run can
  own that store.

## Decision

Each kind of data comes from one place. Two questions choose it: does
a test change it, and what does it cost to make?

| Data                      | Where it comes from                                           | Why                                             |
| ------------------------- | ------------------------------------------------------------- | ----------------------------------------------- |
| Products and categories   | Seeded: the shop's own catalogue                              | No test changes them, and no request makes one  |
| The shared customer       | Seeded: by the setup, once per run, or an account in `.env`   | Its tests only read (lesson 2.3.5)              |
| A customer a test changes | Created on the fly: the `customer` fixture                    | Each test needs its own, and a sign-up is quick |
| The same, with a pool     | Seeded once: the worker's account, by `npm run seed-accounts` | No other test uses it at the same time (2.4.3)  |
| Carts and orders          | Created on the fly, by the test                               | The test changes them                           |
| The signed-in browser     | A snapshot: the setup's `storageState` file                   | One sign-in for the run, not one per test       |

No test data is written straight into a store's tables. When the suite
seeds data or takes a snapshot, it makes the data through the
product's API first, so the data holds only what the product's rules
allow.

### Cleaning up (lesson 2.4.4)

- **Before, not after.** A test cleans what it needs before it starts:
  the `customer` fixture places what is left in the cart and cancels
  every open order, then hands the account over. A teardown runs only
  while its worker lives; a killed worker skips it, and the next run
  would start from what it left.
- **After, only for what costs others while it exists.** Nothing the
  suite makes on ShopLab does: an open order or a cart line blocks no
  one. So no test cleans up at its end.
- **What no test cleans is garbage.** On ShopLab on the web, no request
  deletes an account or an order. The shop's own clear-out removes the
  accounts nobody has used for a while (lesson 7.4), so the suite makes
  as little as it can: the pool, and 2 sign-ups per local run. On the
  services, which you own, a sweep removes the carts nobody has saved
  for an hour (the services' README, "Old carts").

### Time (lesson 2.4.5)

- **Three clocks.** The test's (Node.js on the machine that runs it),
  the browser's, and the shop's. Each has its own time zone, and only
  the first two are the suite's to set.
- **One time zone for the browser.** `playwright.config.ts` sets
  `timezoneId` to Europe/Kyiv, so the pages show the same times on
  every machine. It is not UTC on purpose: a page that forgot to turn
  the shop's UTC time into the customer's would still look right in
  UTC.
- **No time the test did not choose.** A test checks a date or a time
  only when it chose it: in an answer it stubbed, or on a clock it
  set. It never works out "today" from its own clock to compare with
  the shop.
- **The shop's clock is not the suite's.** Freezing the browser's
  clock does not move the shop's. A rule that runs on the shop's clock
  (an order is Shipped after 10 minutes, SL-8) is tested where the
  clock is an input: in the shop's own code, or in the services, where
  a test sets the clock (`vi.setSystemTime`).

### Gates (lesson 2.4.7)

- **Around the gate, not through it.** A gate is a step that checks a
  person, not a program: an emailed or texted code, an authenticator's
  code, a CAPTCHA, a sign-in at another company. Each gate is tested
  once, through the door its makers give testers. Every other test
  starts past it.
- **Email lands in a mail server for tests.** In the services that is
  Mailpit (`SHOPLAB_MAILBOX_URL`). A test reads only the email it
  caused: it sends to an address of its own and waits for that email
  (`codeSentTo` in `api/mailbox-api.ts`).
- **A test checks what the email lets a person do.** The code is used
  to sign in. An email that arrived, with the right subject, proves
  nothing about the code inside it.
- **No back doors.** The shop has no code that always works and no
  switch that turns a gate off in production. A test environment
  changes only where the gate sends (a mail server for tests) or which
  keys it uses (a CAPTCHA's test keys).

### Files (lesson 2.4.8)

- **A file is test data.** A test chooses every file it sends. A file
  whose text is the point is made in the test from the test's own
  lines (`shoppingList` in `tests/api/cart-files.spec.ts`). A file
  whose bytes are the point, as another program saved them, is kept
  in `test-data/`, and `.gitattributes` tells Git never to change it.
  A large file, such as one over a limit, is made in memory
  (`Buffer.alloc`) and never committed. No test reads a file from a
  person's own folders.
- **A download is checked by what it says.** That a file came, of the
  right type and name, shows only that something was sent. The test
  reads the file (`pdfText` in `helpers/pdf-text.ts` for a PDF) and
  checks the values it chose: the lines and the total.
- **A generated document is never compared byte for byte here.** It
  carries the moment it was made, so no two downloads are the same
  file. Where the whole file matters, the test that compares it sets
  the moment itself: the services' quote unit test does.
- **A file a test saves goes to its own folder**,
  `test.info().outputPath()`, or into the report with
  `test.info().attach()`. Workers never share a path.

### Sensitive data (lesson 2.4.9)

- **No real person's data, anywhere in the suite.** Every person is
  invented. Emails use `example.com`, a domain set aside for examples,
  so no email reaches a real inbox. Phone numbers come from a range the
  UK's regulator sets aside for fiction (`+44 20 7946 0xxx`).
- **Copy the shape, never the person.** When real data shows a kind of
  value the tests lack (a name with an apostrophe, letters outside A
  to Z), the suite gets an invented value of that shape
  (`domain/people.ts`). The shape is learned by counting, never by
  copying rows.
- **No copy of production as test data.** A copy of real customers
  holds their names, addresses and phones, and a test environment
  spreads them: into logs, traces, reports and CI artifacts. Where a
  team needs a copy, it is masked inside production first, and a check
  for leftover real values runs after every masking job.
- **A report is data too.** The trace of a failed test keeps the
  body of every request, a password among them. The report is uploaded
  as a CI artifact, which anyone who can read the repository can
  download. So the pool's password is used for nothing else.

## Alternatives rejected

- **One seeded account for every test that changes a customer.** It
  would let CI run those tests, but they would share one list of
  orders, and a test would find the orders of another (lesson 2.3.5).
- **A copy of production's customers, to test with real names.** It
  would bring real people's data into every place a test writes to.
  The shapes are enough, and they come from a count.
- **A snapshot of the shop's database on the web.** The suite cannot
  reach that database, and restoring it would wipe what other learners
  made.
- **Products made for each test.** No request makes a product.

## Consequences

- A test that reads seeded data depends on the seed: a new desk
  product changes the count of the search for Desk. A change to the
  seed runs the tests that read it.
- On CI, the tests that make a customer stay skipped until the
  repository names an account pool. With a pool, each worker signs in
  to accounts of its own, and only the 2 tests that need a new account
  stay skipped (lesson 2.4.3).

## Look again when

- the services get accounts and orders: then a run owns its store, and
  a snapshot can give a slow starting state in one step;
- a test needs a starting state that takes many requests to make,
  such as a customer with many orders.
