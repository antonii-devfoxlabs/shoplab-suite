# The suite's layers

The code the tests stand on is sorted into six layers. Each has one
job. A layer may use the layers below it, and never one above it, so a
change in the shop is made in one layer only.

Why the suite is built this way, and the architectures it rejected:
`docs/decisions/0001-test-architecture.md` (lesson 2.2.11).

| Layer               | Its job                                                            | Here                                         |
| ------------------- | ------------------------------------------------------------------ | -------------------------------------------- |
| Tests               | What is checked, in the shop's words                               | `tests/`, and `fixtures/` that serve it      |
| Domain              | The shop's words: customers, addresses, orders, products, journeys | `domain/`                                    |
| Page and API client | How to reach the shop: its pages, its API, its database            | `pages/`, `components/`, `api/`, `database/` |
| Core                | What every test runs on: runner, browser, requests                 | `@playwright/test`                           |
| Configuration       | Where and how: the shop's address, time limits                     | `config/`, `playwright.config.ts`            |
| Reporting           | What a run tells people: reports, traces                           | `reporter` in `playwright.config.ts`         |

The fixtures belong to the tests: they hand each test the clients and
the data it asks for, so they may use every layer under the tests.

Configuration and reporting stand beside the other four: the core
reads the settings and writes the reports, so a test never reads a
setting itself.

`npm run lint` checks one rule of it: a file in `pages/`,
`components/`, `api/` or `database/` imports nothing from `tests/`, `fixtures/`,
`domain/` or `helpers/` (lessons 2.2.1, 2.2.9, 2.9.12).

## The kind of framework it is

A hybrid of two kinds (lesson 2.2.2):

- **Modular**: the steps that tests repeat live once, in page clients,
  helpers and fixtures, and the tests call them.
- **Data-driven**: where one rule has many cases, the test is written
  once and runs for each row of a list: `requiredFields` in
  `tests/ui/checkout.spec.ts`, the phone lists in
  `tests/api/orders.spec.ts`.

It is not keyword-driven. Every test is TypeScript, written by people
who write code, so `tsc` catches a misspelt step before any test runs.
A table of keywords would pay only if people who do not write code
wrote the tests.

## How the page clients are written

The suite's choices for its page clients (lesson 2.2.3):

- **One page each.** A client knows one page, or one part that many
  pages show (`components/`). A test that crosses pages calls each
  page's client in turn; no client walks a whole journey.
- **Locators out, not values.** A client hands out locators, so a
  test's `expect` keeps retrying until the page is ready. It never
  reads a value off the page and returns it.
- **Actions return nothing.** One action can end on two pages: Place
  Order opens the order, or stays on the checkout with a message. The
  test asks for the next page's client itself.
- **No checks, no requests, no test data.** Checks stay in the tests,
  setup goes into fixtures and helpers, and the values come from the
  test or from `domain/`.

## How the API clients are written

The suite's choices for its API clients (lessons 2.2.9 and 2.2.10):

- **One part of the API each.** A client knows the paths of one part
  of the API: `api/cart-api.ts` the cart's. A test that uses two parts
  uses two clients.
- **Answers out, statuses in the test.** A method sends one request
  and hands back the answer. The test checks the status, because a
  status is often what an API test is about.
- **Every answer is read through a schema.** `readCart` checks the
  answer's shape at run time, then hands the test a typed `Cart`. A
  field that is missing or of another type stops the test there, and
  the message names the field.
- **A schema names the fields the suite reads.** A field the shop adds
  passes. The types come from the schemas (`z.infer`), so the two
  never disagree. What the suite sends is a type alone: the compiler
  checks the code that builds it.
- **Every request goes through a client.** The accounts, cart, orders
  and products APIs each have one, so no test or helper writes a path
  of the API itself (lesson 2.3.9).

## Screenplay: tried on a branch, not used here

Lesson 2.2.4 tried the Screenplay pattern on the branch
`screenplay-prototype`: an actor with a browser of their own, tasks
in the shop's words, questions that hand out locators. It stays on
that branch, because here it would cost more than it saves:

- Almost every test has one customer, and the page clients, fixtures
  and helpers already keep those tests short.
- It adds a layer (`screenplay/`, about 100 lines), a fixture and a
  second way to write a test, which every new teammate must learn.

Look at it again when many tests need two or more people at once, or
the same journeys through both the pages and the API.

## How the fixtures are built

The fixtures are parts that a test asks for, not a parent that every
test inherits from (lesson 2.2.6):

- **One kind of part per file.** `fixtures/pages.ts` makes the page
  clients; `fixtures/customers.ts` makes a new customer. Each fixture
  asks for what it needs by name.
- **Merged where the tests need them.** `fixtures/shop.ts` merges both
  files for the UI tests, and gives the customer the page's own
  request. The API tests import `fixtures/customers.ts` alone, with no
  browser.
- **One `extend` on top, never a chain of them.** A spec file may add
  a part of its own, as `tests/ui/checkout.spec.ts` adds `cart`.
- **No fixture builds everything.** A test gets the parts it names,
  and nothing else.

## Gherkin: tried on a branch, not used here

Lesson 2.2.7 tried Gherkin, the language of behaviour-driven
development, on the branch `bdd-prototype`. It wrote the order cancel
test as a scenario in plain words, and playwright-bdd ran it on the
suite's own fixtures. It stays on that branch, because here it would
cost more than it gives:

- Everyone who writes or changes the tests writes code. The product
  owner agrees a story's examples with the team before it is built,
  and that talk is where the value is; nobody else writes or reviews
  the scenario files.
- It adds a second file for each test's words, steps whose words must
  match them exactly, a command that generates the tests (`bddgen`),
  and a dependency.

The agreed examples become tests whose titles use the shop's words,
tagged with their story (`@SL-8`). Look at Gherkin again when people
who do not write code write or review the scenarios of every story.

## How the test data is made

Where each value a test uses comes from (lesson 2.3.2). Which kind of
data is seeded, created on the fly or restored from a snapshot, and
why: `docs/decisions/0002-test-data.md` (lesson 2.4.1).

- **Things already in the shop** are named once, in `domain/`:
  `domain/products.ts` names each product a test uses (`deskMat`), so
  no test writes the shop's number for it.
- **Flat data**, where a test changes one or two fields, comes from a
  factory: a function with valid defaults that takes the changes
  (lesson 7.4).
- **Data with choices that change several fields together** comes from
  a builder: `anOrder()` in `domain/checkout.ts`, whose steps say the
  choice in the shop's words (`withoutAddress()`).
- One way for each kind of data, never two. Every test starts its own
  builder with `anOrder()`.

## Domain actions

A journey that many tests walk before the part they are about is one
function in `domain/`, named as the shop says it (lesson 2.3.3):
`placeAnOrder` in `domain/orders.ts`. It is a facade: one simple call in
front of the cart helper, the order builder, the orders API client and
the order's schema.

- **Only a journey the test is not about.** A test about placing an
  order places it itself, with `ordersApi.place`, and checks the answer.
  The action serves the tests that start from an order.
- **Built on what is there, no new layer.** An action calls the helpers,
  the clients and the builders. `helpers/` keeps the single steps
  (`addToCart`); `domain/` keeps the journeys made of them.
- **The fastest sure road.** An action takes the API, in UI tests too:
  only what the test checks uses the page (lesson 6.7).
- **It stops when its own step fails**, and hands back what the test
  needs next: the order, with its id. The Act and the checks stay in
  the test.
- **Three copies first.** A journey that one or two tests walk stays in
  them (lesson 2.3.1).

## Ways to get the shared customer

The setup gets the customer the signed-in tests start as in one of
four ways, each a small object of the same shape in
`helpers/sign-in.ts`: a strategy (lesson 2.3.4).

- **Picked once.** `chooseSignInWay()` reads the settings and hands
  back one way: a guest when `SHOPLAB_ACCOUNTS` is `none` (the
  services), an account from the settings when
  `SHOPLAB_CUSTOMER_EMAIL` is set, the pool's shared account when
  `SHOPLAB_ACCOUNT_POOL` is set, and a new invented customer
  otherwise. Nothing else reads those settings.
- **Called, never asked.** The setup calls `way.signIn(request)` and
  does not branch on which way it got. Its title names the way.
- **A test that needs one kind of customer says so.** The account
  tests check Ana Lopez with no orders, so they skip unless the way is
  `aNewCustomer` or `thePoolsSharedAccount`.
- **A new way is one new object** and one line in `chooseSignInWay()`;
  the setup does not change.

## What tests may share

A thing that every test of a worker, or of the whole run, reaches is a
singleton: one object that many tests share (lesson 2.3.5). It is safe
only while nobody changes it.

- **Shared only when no test changes it.** The products in
  `domain/products.ts` and the address in `domain/checkout.ts` are
  `readonly`, so `tsc` refuses a test that changes one. The ways in `helpers/sign-in.ts` hold no data at all.
- **The shared customer has one door.** A test file that starts as
  the shared customer calls `startAsTheSharedCustomer()` from
  `helpers/shared-customer.ts`, never `test.use({ storageState })`
  itself. The door counts the customer's orders before and after each
  test, and fails a test that changed them.
- **A test that changes a customer gets its own**: the `customer`
  fixture. Placing, cancelling and filling a cart are all changes.
  Without a pool it signs up a new customer for each test. With one,
  it signs in to the worker's own account (below).
- **When readers start to read something new** (the cart, the name),
  the door checks that too.

## One account per worker

The account pool (`helpers/account-pool.ts`, lesson 2.4.3) gives each
worker accounts of its own, so a run needs no sign-up.

- **Seeded through the API, by the run.** Before any test, the `seed`
  project (`tests/seed.setup.ts`) signs up the shared account and, for
  each worker of this run, one account per role (`customer`,
  `second-customer`). It signs up only the accounts that are missing,
  so a run with more workers than the last one still finds an account
  for each (lesson 2.4.9). On CI it signs nobody up: there the pool is
  made once, by hand, with `npm run seed-accounts -- <workers>`.
- **Named by the pool, the worker and the role**:
  `<pool>.worker-<n>.<role>@example.com`. The pool's name keeps your
  accounts apart from every other pool on the same shop.
- **The worker's number is `parallelIndex`**: from 0 up to the number
  of workers minus 1, kept by a worker that replaces one after a failed
  test. `workerIndex` counts every worker the run starts, the setup's
  among them, so it runs past the pool.
- **A test checks only what it made.** An account a worker reuses
  holds the orders of earlier tests, so a test counts before and after,
  or reads its own order by id, and never expects an empty list.
- **The fixture cleans before the test, not after it**: it places what
  is left in the cart and cancels every open order, then hands the
  account over. A teardown never runs when its worker is killed, so
  each test starts from a clean account (lesson 2.4.4).
- **A test that needs a new account signs one up**, pool or not, and
  stays skipped on CI: the sign-up test, and "a new customer has no
  orders yet".

## What a test writes out

Some repeats are right where they are (lesson 2.3.6). Don't Repeat
Yourself (DRY) holds for how a test does its work; the parts a test is
about stay Descriptive And Meaningful Phrases (DAMP), written in the
test, even when ten tests repeat them.

- **The values a check expects are written in the test**, as the
  story or the shop's page states them: `productName: "Desk Mat"`,
  `"€89.97"`. Each one is the test's own statement of the rule, made
  apart from the code that keeps it.
- **An expected value never comes from what it checks.** Not read
  from the shop or a page, not taken from the shop's code, not worked
  out with arithmetic or a format string. A check that takes its
  value from the thing it checks agrees with it, right or wrong.
- **What a test only uses has a name, written once**: `deskMat` in
  the Arrange, `anOrder()`, `placeAnOrder()`, the page clients.
- **A table of cases holds written values too.** `requiredFields` in
  `tests/ui/checkout.spec.ts` lists each message as the shop shows it.
  A loop that only walks the table adds no logic.
- **When a rule of the shop changes, its tests change with the
  code.** That second edit is the test agreeing to the new rule, and
  the review sees it.

## The settings

Every setting the suite reads is read once, checked, and handed to the
rest of the code as one typed object, `settings` from
`config/settings.ts` (lesson 2.3.7).

- **One list.** The schema in `config/settings.ts` names every
  setting and what it may hold. A name it does not know, such as a
  typo, or a value that does not fit stops the run before any test
  starts, with the setting's name in the message.
- **Layers, and the later one wins.** The environment's file,
  `config/web.env` or `config/services.env` (in Git, no secrets), then
  your `.env` (not in Git), then the terminal, for one run.
  `SHOPLAB_ENV` picks the environment: `web` unless you say otherwise.
- **A shop's settings live in its environment's file.** `.env` holds
  what is yours: which environment you work on, and your account. A
  shop's address left in `.env` wins over every environment you pick.
- **Nothing else reads `process.env`.** `npm run lint` refuses it
  anywhere but `config/settings.ts`. Code that needs a setting
  imports `settings`.
- **`npm run settings` prints what a run would use**, after every
  layer, with the password hidden.

## What a red tells a stranger

A red is read by someone who did not write the code: a teammate, the
services team, you in six months. The report must answer three
questions without the code (lesson 2.3.8):

- **Where: a named step.** Every helper and domain action that sends a
  request runs inside `test.step`, named in the shop's words:
  `place an order for Desk Mat`, `add 1 × Desk Mat to the cart`. The
  failure's title ends with the step. A test's own lines need none:
  its title and its Arrange, Act and Assert already say where.
- **What, and why: `toHaveStatus`.** Every status check is
  `await expect(answer).toHaveStatus(201)`, from `api/expect.ts`. When
  it fails, it names the path, both statuses and the shop's own reason
  (`Your cart is empty (empty_cart)`), with each field it refused.
- **With what: an attachment.** A domain action attaches the data it
  sent (`order details`), so the request can be read, and sent again
  by hand, from the report.
- **A check never fails on its own.** `toHaveStatus` reads the body
  only to quote it; an answer that is not JSON, such as a 404 page,
  still reports its status.
- **Nothing secret goes into a step's name or an attachment.** The
  report is kept on CI as an artifact (lesson 10.4): the sign-up's
  password stays out of it.

## Changing shared code: small steps under a green run

A change to the code the tests share changes how they work, never what
they check (lesson 2.3.9). It is made in small steps, and the suite is
green after each one:

- **Start green.** Run `npm run check` first. A red that was there
  before you started mixes with the reds your change makes.
- **One move per step, one commit per step.** Add the new code beside
  the old. Move the callers to it, one file at a time. Remove the old
  code when `git grep` finds no caller left.
- **Three checks after every step.** `npm run check:code`; the tests
  that run the changed code, with the settings that make them run it;
  and the counts: `npx playwright test --list`, and the same with
  `--grep @smoke`, whose last lines still count the same tests.
- **See every moved check go red once.** Break what it checks, read
  the red, and put it back.
- **A red step is undone, not debugged.** `git restore .` takes the
  files back to the last green commit. Then take a smaller step.
- **A refactoring step changes no expected value.** A check that must
  change is a change of what the suite tests: its own commit, after the
  refactoring.

## Where the suite does not follow it yet

- Several UI tests (account, cart, catalogue, header, cart quantity)
  still find a few of the page's parts and texts themselves. Move a
  part into its page's client when you next change the test.
