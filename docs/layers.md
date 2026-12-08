# The suite's layers

The code the tests stand on is sorted into six layers. Each has one
job. A layer may use the layers below it, and never one above it, so a
change in the shop is made in one layer only.

| Layer               | Its job                                            | Here                                    |
| ------------------- | -------------------------------------------------- | --------------------------------------- |
| Tests               | What is checked, in the shop's words               | `tests/`, and `fixtures/` that serve it |
| Domain              | The shop's words: customers, addresses, orders     | `domain/`                               |
| Page and API client | How to reach the shop: its pages, its API          | `pages/`, `components/`                 |
| Core                | What every test runs on: runner, browser, requests | `@playwright/test`                      |
| Configuration       | Where and how: the shop's address, time limits     | `playwright.config.ts`, `.env`          |
| Reporting           | What a run tells people: reports, traces           | `reporter` in `playwright.config.ts`    |

The fixtures belong to the tests: they hand each test the clients and
the data it asks for, so they may use every layer under the tests.

Configuration and reporting stand beside the other four: the core
reads the settings and writes the reports, so a test never reads a
setting itself.

`npm run lint` checks one rule of it: a file in `pages/` or
`components/` imports nothing from `tests/`, `fixtures/`, `domain/` or
`helpers/` (lesson 2.2.1).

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
test inherits from (lesson 2.2.5):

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

Lesson 2.2.6 tried Gherkin, the language of behaviour-driven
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

## Where the suite does not follow it yet

- `tests/auth.setup.ts` and `helpers/customers.ts` read settings from
  the environment themselves (lesson 2.3.7).
- The API tests and `helpers/` send requests themselves: there is no
  API client yet, and `helpers/customers.ts` holds both the shop's
  words and the requests (lesson 2.2.8).
- Several UI tests (account, cart, catalogue, header, cart quantity)
  still find a few of the page's parts and texts themselves. Move a
  part into its page's client when you next change the test.
