# ShopLab suite

The test suite you build in **Automation QA from Zero**, Levels 1 and
2, a devfoxlabs course. It tests ShopLab, a small practice shop with a
web interface and a REST API, build 1.0:
<https://shoplab-beige.vercel.app>.

The suite starts as one ready-made test. In Level 1 it grows lesson by
lesson into a suite that runs on every push, in parallel, with a
report. In Level 2 it becomes a framework for ShopLab as a product
with several services, which run from `shoplab-services`. Every test
here passes on ShopLab build 1.0, or on those services.

## What is here

These files are in the repository, so every copy has them:

| Path                                       | What                                                                                               |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `tests/seed.setup.ts`                      | The account pool for the run's workers, made through the API before any test (2.4.9)               |
| `tests/auth.setup.ts`                      | One shared customer, got in the chosen way, and saved (Module 7, 2.3.4)                            |
| `tests/api/catalogue.spec.ts`              | The products API: search, its order, a category with products the test made (6, 8, 2.5.7, 2.5.8)   |
| `tests/api/catalogue-graphql.spec.ts`      | The catalogue in GraphQL: the fields a query names, a refusal in errors (2.9.10)                   |
| `tests/api/catalogue-grpc.spec.ts`         | The catalogue over gRPC: a product in cents, INVALID_ARGUMENT (2.9.10)                             |
| `tests/api/order-events.spec.ts`           | A new order's event, on the feed and on a queue of our own; none for a refusal (2.9.11)            |
| `tests/api/order-rows.spec.ts`             | A placed order is stored as the answer says, read in the database (2.9.12)                         |
| `tests/api/order-event-and-row.spec.ts`    | The order's event and its row tell the same order (2.9.12)                                         |
| `tests/api/cart.spec.ts`                   | The cart API: add, change, remove; out of stock (Modules 6, 8)                                     |
| `tests/api/orders.spec.ts`                 | Orders API: place, read, cancel; the phone rule (Modules 6 to 8)                                   |
| `tests/api/access.spec.ts`                 | Who may read, list and cancel an order: owner, another customer, guest (2.9.8)                     |
| `tests/api/sign-in-code.spec.ts`           | Signing in with a code sent by email; the services only (lesson 2.4.7)                             |
| `tests/api/cart-files.spec.ts`             | A shopping list uploaded, a quote downloaded and read (the services, 2.4.8)                        |
| `tests/api/delivery-names.spec.ts`         | The name on an order, kept as typed, in four invented shapes (lesson 2.4.9)                        |
| `tests/api/cart-settings.spec.ts`          | A cart's own free-delivery line and quote flag; the services only (2.5.2)                          |
| `tests/api/quote-email.spec.ts`            | The quote by email, sent by a background job; the services only (2.5.3)                            |
| `tests/api/free-delivery-line.spec.ts`     | Free delivery from a line picked at random, from a seed; the services only (2.5.4)                 |
| `tests/ui/catalogue.spec.ts`               | The catalogue; a shop that fails (Modules 2, 4, 5, 6, 8, 2.5.7)                                    |
| `tests/ui/product-page.spec.ts`            | The product page: badge, cart, new tab (Modules 5, 8)                                              |
| `tests/ui/cart.spec.ts`                    | The cart: badge, lines, a failed load (Modules 1, 4, 6, 8)                                         |
| `tests/ui/cart-quantity.spec.ts`           | Changing a cart line's quantity (Modules 4, 5, 8)                                                  |
| `tests/ui/header.spec.ts`                  | The header on the empty cart page (Module 8)                                                       |
| `tests/ui/home.spec.ts`                    | The home page: the free-delivery line, written the same on any machine (2.5.5)                     |
| `tests/ui/sign-up.spec.ts`                 | Signing up a new customer with unique data (Modules 7, 8, 2.2.3)                                   |
| `tests/ui/account.spec.ts`                 | Pages of the shared customer, who only reads (Modules 7, 8, 2.3.5, 2.9.2)                          |
| `tests/ui/checkout.spec.ts`                | The checkout form, every required field; an order: cancel it, list it (7, 8, 2.2.3, 2.3.5)         |
| `tests/ui/journey.spec.ts`                 | One journey: a customer buys a Desk Mat and finds the order; checks only the hand-offs (2.5.6)     |
| `tests/ui/healing.spec.ts`                 | The suite's own healers: each finds Add to Cart again and proposes the change, or refuses (2.5.10) |
| `tests/ui/phone-width.spec.ts`             | Four pages fit a phone screen 375 px wide without scrolling sideways (2.9.9)                       |
| `tests/visual/home.spec.ts`                | How the home page looks, against its baseline picture (2.9.1)                                      |
| `tests/visual/account.spec.ts`             | How the account page looks, the email masked (2.9.1)                                               |
| `tests/accessibility/pages.spec.ts`        | Four pages scanned against WCAG's rules; the cart's one reported finding (2.9.3)                   |
| `tests/accessibility/keyboard.spec.ts`     | The sign-in form with the keyboard alone: Tab order and Enter (2.9.4)                              |
| `load/browse.ts`                           | The load test, with k6: 20 visitors at once, catalogue to cart, and its thresholds (2.9.5)         |
| `tests/performance/pages.spec.ts`          | Two pages' load and Add to Cart's latency, each against its budget (2.9.6)                         |
| `pages/catalogue-page.ts`                  | The catalogue page object: its parts and actions (Module 8)                                        |
| `pages/product-page.ts`                    | The product page object: its parts and actions (Module 8)                                          |
| `pages/checkout-page.ts`                   | The checkout page: its form and Place Order (lesson 2.2.1)                                         |
| `pages/order-page.ts`                      | The page of an order: open it, its lines, status, Cancel Order (2.2.1, 2.3.3)                      |
| `pages/sign-up-page.ts`                    | The sign-up page: its form and Create Account (lesson 2.2.3)                                       |
| `components/site-header.ts`                | The header: its links and the cart badge (Module 8)                                                |
| `components/cart-table.ts`                 | The cart table: each product's row and its actions (Module 8)                                      |
| `api/accounts-api.ts`                      | The accounts API: sign up, sign in, sign out (lesson 2.3.9)                                        |
| `api/cart-api.ts`                          | The cart API: its paths, a schema of the cart (lesson 2.2.9)                                       |
| `api/orders-api.ts`                        | The orders API: its paths, a schema of an order (lesson 2.2.10)                                    |
| `api/products-api.ts`                      | The products API: search, a schema of a list of products (2.3.9)                                   |
| `api/catalogue-graphql.ts`                 | The catalogue's GraphQL door: ask, readData, readErrors (2.9.10)                                   |
| `api/catalogue-grpc.ts`                    | The catalogue's gRPC door, a client built from the schema, with a deadline (2.9.10)                |
| `contracts/catalogue.proto`                | Our copy of the catalogue's gRPC schema, from shoplab-services (2.9.10)                            |
| `api/order-events.ts`                      | Listen to the order feed or a queue of our own; wait for one order's event (2.9.11)                |
| `database/order-rows.ts`                   | Read an order's row and lines in the database, as a reader that changes nothing (2.9.12)           |
| `api/sign-in-codes-api.ts`                 | The services' sign-in codes API: send a code, sign in with it (2.4.7)                              |
| `api/mailbox-api.ts`                       | The inbox of a mail server for tests, and the code in an email (2.4.7)                             |
| `api/quote-email-job.ts`                   | A quote email's job, and a wait until it has finished (lesson 2.5.3)                               |
| `api/test-door-api.ts`                     | The services' test door: make a product of the test's own (lesson 2.5.8)                           |
| `api/api-error.ts`                         | The error every API answer may hold, read by a schema (2.2.9)                                      |
| `api/expect.ts`                            | `expect` with `toHaveStatus`: a status check that quotes the shop's reason (2.3.8)                 |
| `config/settings.ts`                       | Every setting, read in layers and checked once; the rest import it (2.3.7)                         |
| `config/web.env`, `config/services.env`    | The settings of each shop the suite tests: build 1.0, the services (2.3.7)                         |
| `config/show-settings.ts`                  | `npm run settings`: prints what a run would use (2.3.7)                                            |
| `helpers/customers.ts`                     | Shared steps, each named in the report: sign up a customer, cancel their orders (8, 2.3.8)         |
| `helpers/cart.ts`                          | Shared steps, named in the report: put a product in the cart (Module 8, 2.3.8)                     |
| `helpers/sign-in.ts`                       | The ways to get the shared customer, and the one place that picks one (2.3.4)                      |
| `helpers/shared-customer.ts`               | The one door to the shared customer; it checks each test left it as found (2.3.5)                  |
| `helpers/pdf-text.ts`                      | The text of a PDF file, for a test that checks a document (2.4.8)                                  |
| `helpers/random.ts`                        | Random numbers from a seed: the same seed gives the same numbers (lesson 2.5.4)                    |
| `helpers/money.ts`                         | Money as the shop writes it, the same on every machine: `euros(5000)` is €50.00 (lesson 2.5.5)     |
| `helpers/healing.ts`                       | Healing by rule: a fallback, matching by five facts; every heal is a proposal (2.5.9, 2.5.10)      |
| `helpers/visual.ts`                        | Visual tests run only in the browser server's browser, or are skipped (2.9.1)                      |
| `helpers/accessibility.ts`                 | An axe scan against WCAG A and AA: one line per finding, details in the report (2.9.3)             |
| `helpers/performance.ts`                   | A page's load measures and a click's latency, from the browser's own reports (2.9.6)               |
| `fixtures/shop.ts`                         | Fixtures of the UI tests: the pages and customers files, merged (2.2.6)                            |
| `fixtures/pages.ts`                        | Fixtures: the open catalogue, the pages, the header (Module 8, 2.2.1)                              |
| `fixtures/customers.ts`                    | Fixtures: a new customer, signed in, on any request (2.2.6); the worker's kept cart (2.7.5)        |
| `fixtures/random.ts`                       | Fixture: a test's random numbers, its seed attached to the report (lesson 2.5.4)                   |
| `fixtures/order-events.ts`                 | A listener that starts before the test acts and closes after it (2.9.11)                           |
| `fixtures/order-rows.ts`                   | A database connection for one test, closed after it (2.9.12)                                       |
| `domain/checkout.ts`                       | The shop's words for a checkout: an address, an order builder (2.2.1, 2.3.2)                       |
| `domain/products.ts`                       | The products the tests use, each by name (lesson 2.3.2)                                            |
| `domain/orders.ts`                         | Domain actions: placing an order in one call, a named step (2.3.3, 2.3.8)                          |
| `domain/people.ts`                         | Invented names, each of a shape real customers write (lesson 2.4.9)                                |
| `test-data/`                               | Files kept byte for byte, as another program saved them (2.4.8)                                    |
| `docs/checkout-map.md`                     | The checkout flow, its controls' locators (Modules 3, 4)                                           |
| `docs/locator-strategy.md`                 | Finding elements and acting on them; healing by rule (Module 4, lesson 2.5.9)                      |
| `docs/review-checklist.md`                 | What to check before a change goes in (Module 8)                                                   |
| `docs/layers.md`                           | Layers, kinds, clients, fixtures, test data, domain actions, sharing, settings, reds (2.2.1–2.3.9) |
| `docs/decisions/0001-test-architecture.md` | Why this architecture, and the ones it rejected (lesson 2.2.11)                                    |
| `docs/decisions/0002-test-data.md`         | Where each kind of test data comes from, and why (lesson 2.4.1)                                    |
| `docs/patterns.md`                         | Problems in the test code, and the pattern for each (lesson 2.3.1)                                 |
| `docs/determinism.md`                      | What can change a test's result, and how the suite locks each source (lesson 2.5.1)                |
| `docs/testability.md`                      | Ways in: what the suite asks of the shop's developers, and has (lesson 2.5.8)                      |
| `docs/stability-audit.md`                  | The whole suite against a stable-test checklist: every dial, every file, each finding (2.5.10)     |
| `docs/flakiness.md`                        | Flaky tests: measure, detect, diagnose, repair, retry, quarantine, races in the shop (2.6.1–2.6.9) |
| `scripts/record-runs.ts`                   | `npm run record-runs -- 10`: ten runs of the suite, kept in `run-history/` (2.6.1)                 |
| `scripts/flake-rate.ts`                    | `npm run flake-rate`: the run history, each red test and its count (2.6.1)                         |
| `scripts/find-polluter.ts`                 | `npm run find-polluter -- <file>:<line>`: what turns it red (2.6.4)                                |
| `scripts/quarantine.ts`                    | `npm run quarantine`: each quarantined test has an owner, an issue and a date (2.6.8)              |
| `scripts/profile-reporter.ts`              | `npm run profile`: phases, workers, processes, setup parts, slowest tests (2.7.1, 2.7.2, 2.7.5)    |
| `scripts/page-requests.ts`                 | `npm run page-requests -- /products/11`: a page's navigation moments and what it loads (2.7.6)     |
| `scripts/owners.ts`                        | `npm run owners`: every test file has an owner; `-- Kofi` runs Kofi's tests (2.7.7)                |
| `config/owners.ts`                         | Who answers for each test file (2.7.7)                                                             |
| `scripts/minutes.ts`                       | `npm run minutes -- <owner>/<repository> <run>`: what each job of a run bills (2.7.8)              |
| `scripts/summary.ts`                       | `npm run summary -- . test=failure`: a run's summary page, as the report job writes it (2.8.4)     |
| `scripts/history.ts`                       | The report job adds each run of main to the branch `history` (2.8.4)                               |
| `scripts/notify.ts`                        | `npm run notify -- --replay upstream/history`: the notices a history would have sent (2.8.4)       |
| `scripts/browser-server.ts`                | `npm run browser-server`: Playwright's browser server in Docker, the tests' own version (2.8.8)    |
| `scripts/load.ts`                          | `npm run load`: the load test with k6 in Docker, against the services on this computer (2.9.5)     |
| `scripts/page-metrics.ts`                  | `npm run page-metrics`: each performance measure's median and spread over the last run (2.9.6)     |
| `scripts/scan.ts`                          | `npm run scan`: ZAP's passive scan in Docker, only against a shop on this computer (2.9.8)         |
| `scripts/tool-facts.ts`                    | `npm run tool-facts -- <package>`: what it is, licence, releases from npm (2.10.1, 2.10.3)         |
| `scan/rules.tsv`                           | What each scan finding does: fail, warn or ignore, with the reason (2.9.8)                         |
| `docs/speed.md`                            | Speed: profile, processes, shards, shared things, setup, runtime, selection, money (2.7.1–2.7.8)   |
| `docs/pipeline.md`                         | The pipeline: stages, gates, environments, proofs; tools; the report; access (2.8.1–2.8.6)         |
| `docs/triage.md`                           | Who triages a red run of main, by when, and the record it gets (2.8.5)                             |
| `docs/visual.md`                           | Visual tests: baselines, noise measured, the threshold, review (2.9.1)                             |
| `docs/accessibility.md`                    | Accessibility: what the scan checks, known findings, what a person checks (2.9.3)                  |
| `docs/load.md`                             | Load: only against a shop you own, the target, the scenario and profile, what it measured (2.9.5)  |
| `docs/performance.md`                      | Page performance: the measures, the budgets, the noise from run to run (2.9.6)                     |
| `docs/security.md`                         | Security: what the security job checks, what fails it, what a person reviews, exceptions (2.9.7)   |
| `docs/mobile.md`                           | Mobile: a website on a phone, where each mobile risk is checked (2.9.9)                            |
| `docs/other-apis.md`                       | GraphQL and gRPC: what changes in the client, the schema and the checks (2.9.10)                   |
| `docs/messages.md`                         | Messages that arrive later: listen first, match by id, the promise, a marker (2.9.11)              |
| `docs/database.md`                         | Reading the database: ask the door first, read as a reader, a value of your own (2.9.12)           |
| `docs/tool-choice.md`                      | Gates, weights; beside the UI; who writes; who keeps; the trial (2.10.1, 2.10.3 to 2.10.6)         |
| `config/triage.ts`                         | The triage rota, the working day, `triageBy` and `onDuty` (2.8.5)                                  |
| `scripts/permissions.ts`                   | `npm run permissions`: what each workflow's token may do, what runs beside it (2.8.6)              |
| `docs/bug-report.md`                       | How to report a red that is the shop's fault (Module 9)                                            |
| `docs/level-1-checklist.md`                | The whole suite against Level 1's promise (Module 10)                                              |
| `docs/level-2-checklist.md`                | The whole framework against Level 2's promise: commands, records, settings (2.10.8)                |
| `docs/migration.md`                        | Moving the storefront team's Selenium tests: parity first, one test at a time (2.10.7)             |
| `pull_request_template.md`                 | What every pull request says before its review (Module 10)                                         |
| `.github/workflows/tests.yml`              | The suite on GitHub: every push, every night; a burn-in of each pull request (M10, 2.6.2)          |
| `.github/workflows/shards.yml`             | By hand: the suite on three machines, `--shard`, one merged report (2.7.3)                         |
| `.github/workflows/image.yml`              | Builds the CI image and publishes it, when a pull request changes its inputs (2.8.2)               |
| `ci/Dockerfile`                            | The CI image: Debian, Node.js and Chromium, each pinned; no packages (2.8.2)                       |
| `playwright.config.ts`                     | Shop address, deadlines, no retries, evidence, report (Modules 9, 10)                              |
| `.env.example`                             | The names of the settings, with no values (Module 7)                                               |
| `package.json`                             | The packages the suite needs, at fixed versions                                                    |
| `package-lock.json`                        | The exact version of every package, theirs included                                                |
| `tsconfig.json`                            | How TypeScript checks the tests and the code they share                                            |
| `.oxlintrc.json`                           | Lint rules: awaited steps; no sleep, `any`, pause, `process.env`; layers (5–9, 2.2, 2.3.7)         |
| `.prettierrc.json`                         | How Prettier lays every file out: lines of 78 or less (Module 8)                                   |
| `.nvmrc`                                   | The Node.js version the suite is written for: 24                                                   |
| `.gitignore`                               | What Git leaves out: what the commands below make                                                  |

The commands below make the rest on your computer, and Git leaves
it out:

| Made by                           | What                                     |
| --------------------------------- | ---------------------------------------- |
| `npm install`                     | `node_modules/`: the packages themselves |
| `npx playwright install chromium` | The browser, in a cache folder of yours  |
| `npx playwright test`             | `test-results/`: what the last run left  |
| `npx playwright test`             | `playwright-report/`: its HTML report    |
| `npx playwright test`             | `playwright/.auth/`: a saved sign-in     |
| You, from `.env.example`          | `.env`: your settings and passwords      |

The course explains every file. Lesson 1.1 reads the test for its
three parts; lesson 1.6 installs the tools, runs the test and says
what each piece is for. Module 2 writes tests line by line and
explains the runner; Module 7 explains the config. Until then, treat
the files you have not met yet as ready-made.

## Run it

You need Node.js 24 and Git. In the folder where you keep your
projects:

```bash
git clone https://github.com/antonii-devfoxlabs/shoplab-suite.git
```

```bash
cd shoplab-suite
```

```bash
git switch -c my-suite m01
```

```bash
npm install
```

```bash
npx playwright install chromium
```

On Linux, add `--with-deps`: `npx playwright install --with-deps
chromium` also installs the system libraries the browser needs, and
asks for your password to do it.

```bash
npx playwright test
```

The suite tests build 1.0 unless you say otherwise. To sign in to an
account that exists, copy `.env.example` to `.env` and fill it in.
Lesson 7.7 explains it; never commit `.env`. Every setting is read
and checked in `config/settings.ts`, and `npm run settings` prints
what a run would use (lesson 2.3.7).

The API tests of the cart also run against ShopLab's services
(`shoplab-services`), which have no accounts yet. Their settings are
in `config/services.env`; pick them with `SHOPLAB_ENV`, and the setup
signs nobody in (lessons 2.3.4, 2.3.7):

```bash
SHOPLAB_ENV=services npx playwright test tests/api/cart.spec.ts
```

`npx tsc --noEmit` checks the test code without running it.
`npm run lint` reads it for a step nobody awaits (lesson 5.1
explains why), for a fixed sleep (lesson 5.4), for a function
that hands back a value of type `any` (lesson 8.6), for a
`page.pause()` left in a test (lesson 9.4), and for `process.env`
read outside `config/settings.ts` (lesson 2.3.7).
`npm run format` lays every file out the one way `.prettierrc.json`
sets (lesson 8.6). `npm run check:code` runs the three checks that
read the code: `tsc`, the linter, and Prettier's check of the layout.
`npm run check` runs them first, then the tests. It also fails when a
test file still holds a `test.only` (lesson 2.4 explains why).
Before you ask anyone to review a change, read it against
`docs/review-checklist.md` (lesson 8.8). When a red test is the
shop's fault, report it as `docs/bug-report.md` says (lesson 9.6).
Every change joins the suite through a pull request of its own,
which `pull_request_template.md` fills in (lesson 10.1).
GitHub runs `npm run check` on every push to the main branch and to
every pull request, as `.github/workflows/tests.yml` says (lesson
10.3). There it skips the tests that sign up a customer, unless the
repository's variable `SHOPLAB_ALLOW_SIGN_UP` is `yes`. With an
account pool (the variable `SHOPLAB_ACCOUNT_POOL` and the secret
`SHOPLAB_ACCOUNT_POOL_PASSWORD`), those tests sign in to accounts made
once with `npm run seed-accounts -- 2` and run there too
(lesson 2.4.3, `docs/layers.md`, "One account per worker"). On your
computer a run makes its own pool first (lesson 2.4.9). A run split
with `--shard` gives each shard accounts of its own; for a sharded CI
run, seed them with `npm run seed-accounts -- 2 3` (lesson 2.7.3).
Every run writes an HTML report to `playwright-report/`, and
`npx playwright show-report` opens it. On GitHub the run keeps that
report as an artifact called `playwright-report`, which you download
from the run's page (lesson 10.6).
A run uses Chromium alone. `SHOPLAB_BROWSERS=all` adds the browser
matrix: the UI tests in Firefox, WebKit and an emulated phone, after
`npx playwright install firefox webkit` (lesson 2.8.7,
`docs/pipeline.md`, "The browser matrix"). The pipeline runs it at
night.
`npm run browser-server` starts Playwright's browser server in Docker
on port 3000, and `SHOPLAB_BROWSER_SERVER=ws://127.0.0.1:3000/` makes a
run use it instead of its own browsers: a remote browser, and what it
costs in speed and stability (lesson 2.8.8, `docs/pipeline.md`,
"Remote browsers").
The visual tests run only in that server's browser, in the project
`visual`: `npx playwright test --project=visual` with the setting
(lesson 2.9.1, `docs/visual.md`). Without it they are skipped.

The accessibility tests run in the project `accessibility`, in every
run: an axe scan of four pages against WCAG's rules, and the sign-in
form with the keyboard alone (lessons 2.9.3 and 2.9.4,
`docs/accessibility.md`).

The load test is not a Playwright test: k6 runs it, in Docker, with
`npm run load`, against the services on your computer (lesson 2.9.5,
`docs/load.md`). On GitHub the `load` job runs it against the services
it starts, and a crossed threshold turns the job red. Never point it at
the deployed shop.

The performance tests run in the project `performance`, in every run,
one at a time: two pages' load and Add to Cart's latency, each against
its budget. `npm run page-metrics` prints what they measured (lesson
2.9.6, `docs/performance.md`).
The workers take the tests one at a time, not a file at a time
(`fullyParallel`, lesson 10.7), so every test must pass alone and in
any order.
On GitHub the smoke set runs first, and the whole suite only after it
passes. The workflow also runs every night at 02:30 UTC, and by hand
from the **Run workflow** button on the **Actions** tab (lesson 10.8).
There a red test gets one retry on the same commit, and a test that
passes only on it is reported `flaky` and still fails the run
(`--fail-on-flaky-tests`). On a pull request, once that run is green,
the `burn-in` job runs every test the pull request adds or changes ten
times (`docs/flakiness.md`, "Detecting", lesson 2.6.2). A flaky test
that cannot be repaired today waits in quarantine: the tag
`@quarantine`, an owner, an issue and a date. The run leaves it out,
and the `quarantine` job runs it ten times without turning the run
red (`docs/flakiness.md`, "Quarantine", lesson 2.6.8).
Once a module, and before you call the suite done, read the whole
suite against `docs/level-1-checklist.md` (lesson 10.9), then against
`docs/level-2-checklist.md` (lesson 2.10.8).

## How the suite is laid out

Every new file and test follows these rules (Module 8). Then anyone
can find it, tell what it is from its name, and run it with the tests
like it.

**Folders**

- `tests/api/`: tests that only send requests; no browser opens.
- `tests/ui/`: tests that use the shop's pages in a browser.
- `tests/seed.setup.ts`, then `tests/auth.setup.ts`: the setup the
  other tests wait for.
- `scripts/`: commands you run by hand, never in a run:
  `npm run seed-accounts`, for a pool that CI uses (lesson 2.4.3);
  `npm run record-runs` and `npm run flake-rate`, to measure flaky
  tests (lesson 2.6.1); `npm run find-polluter`, to find the test
  that turns another red (lesson 2.6.4); `npm run quarantine`, to
  check the quarantine (lesson 2.6.8); `npm run profile`, to see where
  a run's time goes (lesson 2.7.1); `npm run page-requests`, to see
  what one page's navigation waits for and loads (lesson 2.7.6);
  `npm run owners`, to check who answers for each test file, or to run
  one owner's tests (lesson 2.7.7); `npm run minutes`, to see what a
  run of the workflow bills (lesson 2.7.8); `npm run browser-server`,
  to run the tests in a remote browser (lesson 2.8.8). The pipeline's
  report job runs `npm run summary`, `npm run history` and
  `npm run notify`; run `npm run notify -- --replay` to see what a
  history would have sent (lesson 2.8.4).
- `pages/`, `components/`, `api/`, `helpers/`, `fixtures/`: the code
  the tests share. No test file goes there, and their code never
  imports a test.

**Names**

- A test file is named after the part of the shop it tests, in
  lower case with `-` between words, and ends in `.spec.ts`:
  `tests/ui/cart-quantity.spec.ts`. The folder says API or UI, so
  the name does not.
- A page object: `pages/<page>-page.ts`, its class `<Page>Page`:
  `catalogue-page.ts`, `CataloguePage`.
- A component object: `components/<part>.ts`, its class named after
  the part: `cart-table.ts`, `CartTable`.
- An API client: `api/<part of the API>-api.ts`, its class named
  after the part: `cart-api.ts`, `CartApi`.
- Helpers: `helpers/<what they work on>.ts`, each function named for
  what it does: `helpers/customers.ts`, `signUpCustomer`.
- A group names a feature; a test names an action and its result.

**Tags**

- A test that checks a ShopLab story carries the story's id as a
  tag: `@SL-4`. The stories are on the shop's page
  `/docs/requirements`.
- When every test of a group checks one story, the group carries
  the tag, once. A test in that group that also checks another
  story carries that story's tag too.
- A test that checks no story carries no tag.
- `npx playwright test --grep "@SL-4"` runs the tests of one story.
- A few tests also carry `@smoke`: the smoke set, one test for each
  part of the shop's main road (lesson 10.8). It runs only as a
  guest, because the pipeline signs nobody up. `npm run smoke` runs
  it.

## One Git tag per module

The suite has a Git tag at the end of each module, so you can compare
your work with the course's at the same point:

| Tag   | The suite at the end of                               |
| ----- | ----------------------------------------------------- |
| `m01` | Module 1, What Automation Is For                      |
| `m02` | Module 2, The Anatomy of a Test                       |
| `m03` | Module 3, The Web, for Automation                     |
| `m04` | Module 4, Locators and Actions                        |
| `m05` | Module 5, Asynchrony and Waiting                      |
| `m06` | Module 6, API Tests                                   |
| `m07` | Module 7, State, Setup and Test Data                  |
| `m08` | Module 8, Structure: Page Objects and Readable Suites |
| `m09` | Module 9, Failures and Debugging                      |
| `m10` | Module 10, Tests in the Pipeline                      |

Level 2's tags carry its module numbers, `l2-m01` to `l2-m10`. Each
lesson that changes the suite also has one, such as `l2-m10-l8`:

| Tag      | The suite at the end of Level 2's                       |
| -------- | ------------------------------------------------------- |
| `l2-m01` | Module 1, Test Strategy Across Levels                   |
| `l2-m02` | Module 2, Framework Architectures                       |
| `l2-m03` | Module 3, Design Patterns and Code Quality in Test Code |
| `l2-m04` | Module 4, Test Data at Scale                            |
| `l2-m05` | Module 5, Stable by Design                              |
| `l2-m06` | Module 6, Flaky Tests: Finding and Removing             |
| `l2-m07` | Module 7, Speed: Parallelism and Runtime                |
| `l2-m08` | Module 8, Pipelines and Environments                    |
| `l2-m09` | Module 9, Beyond Functional Web Tests                   |
| `l2-m10` | Module 10, Choosing Tools                               |

`git switch -c my-suite m01` above starts your own branch,
`my-suite`, from the tag. Your work goes there, and `git diff m01`
shows how it differs from the course's.

## Use invented data only

ShopLab is a practice shop that other learners use too. Its data is
readable by them. Use invented names and `@example.com` addresses,
never your own.
