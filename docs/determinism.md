# What can change a test's result

A test is deterministic when the same test, run against the same build
of the shop, always gives the same verdict. Anything else the test
reads can change between two runs and flip it: a hidden input. This
file lists the six sources of hidden inputs, the sign each leaves in a
run, how to turn each one on purpose (the dial), and how this suite
locks it (lesson 2.5.1).

Turn one dial at a time, from a green run. A dial that flips the
verdict has found a hidden input: lock it, then turn every dial again.

| Source      | What changes between runs                                   | The sign it leaves                   | Turn the dial                                                 | How this suite locks it                                                                                  | Lesson          |
| ----------- | ----------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------- |
| Order       | Which tests ran before this one, in the same worker         | Red only alone, or only after a test | `npx playwright test --shuffle`                               | Each test arranges its own data, on a new page; `fullyParallel: true`                                    | 2.8, 10.5       |
| Time        | The date and the hour; the minute turning during a test     | Red at some hours, or near midnight  | Wait in the test until the minute turns; run it near midnight | A moment the test chooses (`page.route`), checked as written text; the services' tests set their clock   | 2.4.5           |
| Concurrency | Which tests run at the same time, on what they share        | Red only with several workers        | `npx playwright test --repeat-each=8 --workers=8`             | Accounts of each worker's own (`parallelIndex`); the shared customer is read only, behind a door         | 2.3.5, 2.4.3    |
| Data        | What earlier tests and runs left in the shop                | Red only on the second run           | Run it twice                                                  | Data the test makes; clean before the test, in the fixture; check only what the test made                | 2.4.1–2.4.4     |
| Network     | How fast and how well each answer arrives                   | Red on a slow line; a timeout        | `page.route` an answer late, or failed                        | Wait on an element or a response, never a fixed time; third parties stubbed or played by a stand-in      | 5.4, 5.7, 2.4.6 |
| Environment | The machine: its time zone, the browser, the shop, settings | Red only on CI, or on one machine    | `TZ=UTC`; `SHOPLAB_ENV=services`; the run in a container      | `timezoneId` and `locale` in `playwright.config.ts`; every setting in `config/settings.ts`; pinned tools | 10.3, 2.3.7     |

Every lock holds within a range. The network lock holds while an
answer comes within the check's timeout, 5 seconds here; past it the
test is red. When a dial flips a test that was locked, that range has
been passed: find out why the shop got slower, and do not raise the
timeout to hide it.

## Shared things

Some of what a test reads has one copy for everyone who uses the same
shop: every test of this run, every other run against it, other teams'
suites, and people testing by hand. No fixture of this suite cleans
it, and anyone may change it while a run goes on (lesson 2.5.2).

For anything a test reads, ask two questions: who else reads it, and who
else can change it. If anyone else can change it, the test either sets
its own value on something it owns, or reads the value as it is now.
No test changes a shared copy, not even to put it back after.

| Shared thing                           | One copy for                     | Who else can change it                                        | How this suite locks it                                                                                                                                    |
| -------------------------------------- | -------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A shop setting: the free-delivery line | Every cart in the shop           | Another suite, a person, the shop's team                      | Each test sets the line on its own cart (`setOwnSettings`); no test changes the shop's copy                                                                |
| A feature flag: the quote              | Every cart in the shop           | The same                                                      | The same: each side of the flag is tested on a cart that sets it                                                                                           |
| A cache                                | Everyone whose request passes it | Nobody on purpose: it serves an older copy until it refreshes | The tests read the API, which Vercel answers fresh for every request (`x-vercel-cache: MISS`); no test reads back through a cache what it has just changed |
| The shop itself: build, services       | Every run pointed at it          | A deploy, a restart, the team that owns it                    | Your own copy of the services on your computer; CI tests build 1.0 and skips what needs the services                                                       |
| Another run: the account pool          | Every run that names that pool   | Another run with the same pool name                           | One pool per person or machine (`SHOPLAB_ACCOUNT_POOL`); CI has its own                                                                                    |

## Readiness signals

Some of the shop's work goes on after it has answered, and some parts
of it show a change later than others (lesson 2.5.3). A test that
reads too soon is red on a slow day and green on a fast one. Before
each step, ask what must be finished, and wait for the sign that says
so.

The best sign is one the work gives itself: a job's status, or a page
that marks itself awake. Where nothing says when, ask the place the
reader looks until the change is there, for as long as the shop
promises. Never a fixed time, never a quiet network, and never the
answer alone: an answer says the shop has taken the work, not that the
work is done.

| Hard case                         | What may not be done yet       | The signal                                                  | How this suite waits                                                                                      |
| --------------------------------- | ------------------------------ | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Hydration                         | The page's code is awake       | ShopLab adds its controls only once its code is awake (3.4) | On the controls themselves, with auto-waiting; a page with server-written controls needs a page-wide mark |
| A background job: the quote email | The email has gone             | The job's status, at the address in `location`              | `finishedQuoteEmail`: asks the job until it is not pending, for SV-10's 10 seconds                        |
| Eventual consistency: the inbox   | The inbox shows the email      | None                                                        | `expect.poll` on the inbox until the email is there                                                       |
| Eventual consistency: a cache     | The cached copy has the change | None                                                        | The tests read the API, where no cache sits in between ("Shared things")                                  |

## Randomness

Some inputs change on every run because they are random: a value a
test makes up, or the order of a list that nobody promised (lesson
2.5.4). A random value finds cases nobody chose. But a red it caused
can be made again only if the run kept the seed: the number the random
numbers came from.

Every random value that can change a verdict comes from the `random`
fixture (`fixtures/random.ts`). It attaches its seed to the test, so a
red run prints it, and `SHOPLAB_SEED=<seed>` makes the same numbers
again. The lint refuses `Math.random()`. A random value that only makes
a name unique, such as `crypto.randomUUID()` in an email, may stay: no
check reads it.

An order is part of a result only where the shop promises it. Where it
does not, the test sorts the list by a key of its own before comparing.

| Random input                           | What changes between runs                           | Turn the dial                                           | How this suite locks it                                                                 |
| -------------------------------------- | --------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| A value a test makes up: the line      | The value, on every run                             | `--repeat-each=30`                                      | The `random` fixture: one seed per test, printed on a red, `SHOPLAB_SEED` to make again |
| The order of a list: a shopping list's | The order the shop returns, where it promises none  | Return the list in another order (a database, a change) | Sort by a key of the test's own (`productId`), then compare                             |
| The order of a list: search results    | Nothing: `/docs/api` promises `name-asc` by default | -                                                       | Checked as it comes: the order is part of the result                                    |

## Drift

Some inputs are the same on every run of one machine and differ from
one machine to the next: they drift (lesson 2.5.5). A test that is
green on the laptop that wrote it can be red on the next one, every
time, with no change to the test or the shop.

| Drifting input | What changes between machines                    | Turn the dial                                         | How this suite locks it                                                                  |
| -------------- | ------------------------------------------------ | ----------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Locale         | How Node.js writes money and dates in a test     | `LC_ALL=de_DE.UTF-8` on the command                   | `euros()` in `helpers/money.ts` names its locale; `locale` in `playwright.config.ts`     |
| Viewport       | The window's width and height, and so the layout | `test.use({ viewport: { width: 375, height: 667 } })` | One window in the config (`Desktop Chrome`); a check on what the page shows at any width |
| Machine speed  | How long each step takes                         | `docker update --cpus 0.01` on a service              | No time limit in a functional test; timeouts with room, in the config                    |

A test that needs a layout or a speed checks it on purpose, in a test
that names its window or its budget: not by chance, in a test about
something else.

## Test size

Every step of a test is one more place where a dial can turn it red,
and the first red ends the test: no step after it runs (lesson 2.5.6).
A long test is red more often than a short one, and its red checks
less. A short, atomic test checks one behaviour, makes everything else
it needs itself, through the API, and needs no other test.

Each behaviour has a short test. A journey, a customer's whole path
through the pages in one test, checks only what one page hands on to
the next. The suite keeps one.

| Shape        | What it checks                                              | What a red tells you                                                          | Where in this suite                                  |
| ------------ | ----------------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------- |
| A short test | One behaviour; everything before it is made through the API | Which behaviour broke; every other test still gives its verdict               | Every other test file                                |
| A journey    | What one page hands on to the next                          | The step where the pages stopped joining up; the steps after it are unchecked | `tests/ui/journey.spec.ts`, its steps in `test.step` |

## Brittle checks

A brittle test is red after a change that breaks no promise of the
shop, and it is red on every run after it (lesson 2.5.7). It is not
flaky: a flaky test changes its verdict with nothing changed. A rerun
or a retry gives a brittle test the same red, and no lock fixes it.
What it checks does.

A check is over-specified when it asks for more than the shop
promises, in its requirements or its API documentation. The extra is
incidental detail: a value that is true today, which nobody promised
and the test did not set up itself. For each check, ask which promise it
reads. Then ask two questions: does a harmless change leave it green,
and does a broken promise turn it red?

| The check pins                        | A harmless change that breaks it | Check instead                                                 | Where in this suite                                         |
| ------------------------------------- | -------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------- |
| How many products the catalogue holds | A new product                    | One product that must be there, and one that must not         | `tests/api/catalogue.spec.ts`, `tests/ui/catalogue.spec.ts` |
| Which product comes first             | A new product that sorts first   | The promised order, whatever the names: `toSorted`            | `tests/api/catalogue.spec.ts`                               |
| Every field of an answer              | A new field                      | Only the fields the test reads: a schema that passes the rest | `api/*-api.ts`                                              |
| An order nobody promised              | The same lines in another order  | Sort by a key of the test's own (lesson 2.5.4)                | `tests/api/cart-files.spec.ts`                              |

The same extra can move in two ways. When a dial moves it from run to
run, the check is flaky (the cart lines of lesson 2.5.4). When the
shop's own harmless change moves it, the check is brittle. Either way,
the cure is the same: check the promise.
