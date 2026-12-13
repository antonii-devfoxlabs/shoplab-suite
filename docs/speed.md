# Speed

How long the suite takes, where that time goes, and what was done to
make it shorter. Each part comes from a lesson of Module 7.

## Profiling: where the time goes

- **Wall time**: the time from the start of a run to its end, as a
  clock on the wall shows it. Playwright prints it on the last line:
  `74 passed (9.7s)`.
- **Test time**: the time of every test added up, on all workers
  together. With several workers it is longer than the wall time.
- **A profile**: the wall time and the test time, each split into the
  parts that spent them. Measure it before you change anything for
  speed, and change the biggest part first.
- **The phases of a test**: setup (fixtures and hooks, before and after
  the test), browser launch, navigation, waiting (checks that wait for
  the page), requests, actions (click, fill), and the test's own code.
  A click that opens a page does not wait for it: the next check does,
  so a page's load often shows up as waiting.
- **The slowest worker sets the wall time.** A run ends when its last
  worker ends. A worker that finishes early waits.
- **Measure more than once.** Runs vary. Run the profile three times
  and give the spread, not one number.

How to profile:

```bash
npm run profile
npm run profile -- tests/api
```

`npm run profile` runs the suite with `scripts/profile-reporter.ts`
beside the dot reporter. After the run it prints the test time by phase,
each worker's busy time, the time no test ran, and the five slowest
tests.

## The baseline

Three runs of `npm run profile` on 11 December 2026, on a MacBook Pro
with an Apple M2 Pro (12 logical cores, 16 GB of memory, macOS 26),
against ShopLab build 1.0 served on the same machine, so the network
adds almost nothing. Six workers, the default there.

| Measure                | Three runs       |
| ---------------------- | ---------------- |
| Wall time              | 9.5 s to 10.5 s  |
| Test time, all workers | 35.5 s to 39.0 s |
| Setup                  | 42% to 44%       |
| Requests               | 27% to 28%       |
| Waiting                | 15% to 18%       |
| Busiest worker         | 8.3 s of 9.7 s   |
| No test running        | 1.2 s to 1.3 s   |

With `--workers=12` the wall time was 9.1 s and 9.3 s, and the test
time grew to 50.1 s and 52.9 s: each worker launches its own browser
and signs in its own accounts. With `--workers=1` the wall time was
34.3 s.

The biggest phase is setup, and more than half of it is the `customer`
fixture: it signs in, empties the cart and cancels open orders before
every test that asks for a customer.

## Models of parallelism: what a worker is made of

A run is made of processes. A process is a program the operating system
runs, with memory of its own that no other process can see.

| Part           | How many                        | Kept apart there                                    |
| -------------- | ------------------------------- | --------------------------------------------------- |
| Runner         | 1 process                       | Hands out the tests, gathers the results            |
| Worker process | Up to `workers` at once         | Module variables, worker fixtures, the pool account |
| Browser        | 1 for each worker process       | Launched when the worker's first test needs it      |
| Context        | 1 for each test                 | Cookies, storage, cache: a clean browser profile    |
| Page           | 1 for each test, in its context | The tab the test drives                             |

Nothing in the run keeps the shop, its database or files on disk apart:
every test shares them.

Playwright keeps a worker process for many tests. It starts a new one
on the same lane when the next test belongs to another project (seed,
then setup, then chromium), and after every failed test. The profile
counts them under "Worker processes": a green run of this suite starts
8 on 6 lanes.

What each part cost to start, on the machine of "The baseline", three
runs on 11 December 2026:

| Part                      | Time to start                           |
| ------------------------- | --------------------------------------- |
| A new worker process      | 0.27 s to 0.31 s, after a failed test   |
| A browser, once a process | 0.11 s to 0.15 s (middle of 6 launches) |
| A context                 | 3 ms to 4 ms (middle of 44 tests)       |
| A page                    | 37 ms to 41 ms (middle of 44 tests)     |

## Per file or per test

The config shares the tests out one at a time (`fullyParallel: true`,
lesson 1.10.5). Three runs each way, on the same machine and day:

| Measure        | Per file (`fullyParallel: false`) | Per test         |
| -------------- | --------------------------------- | ---------------- |
| Wall time      | 12.2 s to 12.3 s                  | 9.0 s to 9.9 s   |
| Test time      | 33.4 s to 34.2 s                  | 34.7 s to 36.6 s |
| Busiest worker | 10.3 s to 10.4 s                  | 7.1 s to 8.0 s   |
| Least busy     | 2.8 s                             | 5.2 s to 5.5 s   |

Per file, two files hold the run: `ui/checkout.spec.ts` (10 tests) and
`api/orders.spec.ts` (15 tests) each stay on one worker. Per test, every
file is spread over all six. Then one test holds the run: the journey,
about 2.8 s, starts last, at about 7 s, and the other workers wait for
it. No way of sharing can cut a run below its longest test.

Per test, a `beforeAll` runs once in every worker that takes a test of
its file. This suite has none, so per test costs it nothing there.

## Sharding across machines

A shard is one slice of the suite, run as a run of its own, usually on
a machine of its own: `npx playwright test --shard=2/3` runs the second
of three slices. A sharded run ends when its slowest shard ends.

- **How Playwright splits.** Per test (`fullyParallel: true`), it takes
  the tests in file order, counts those not skipped when the files load,
  and cuts them into slices of equal count. It knows nothing of how long
  a test takes.
- **Every shard is a whole run.** It runs the `seed` and `setup`
  projects again, and numbers its workers from 0. So the account pool
  puts the shard's number in each worker's account name:
  `<pool>.shard-2.worker-0.customer@example.com`.
- **One report from many.** Each shard writes a blob report
  (`--reporter=blob`, `blob-report/report-<shard>.zip`).
  `npx playwright merge-reports --reporter=html <folder>` makes one HTML
  report from all of them.

Five runs of each shard on its own, on the machine of "The baseline",
11 December 2026, six workers in each:

| Run          | Tests run | What it holds                    | Wall time        |
| ------------ | --------- | -------------------------------- | ---------------- |
| Whole suite  | 74        | All 26 files                     | 10.1 s to 10.7 s |
| Shard 1 of 3 | 2 + 24    | API files, most of orders        | 4.2 s to 4.8 s   |
| Shard 2 of 3 | 2 + 24    | The rest of the API, first UI    | 4.0 s to 4.5 s   |
| Shard 3 of 3 | 2 + 24    | Checkout, journey, last UI files | 7.0 s to 7.7 s   |

The counts are equal; the times are not. Shard 3 holds the slow UI
files: `ui/checkout.spec.ts` (10 tests) and the journey test. "2 +"
counts the `seed` and `setup` tests every shard runs.

On GitHub (`.github/workflows/tests.yml`, six runs on 11 December 2026, an
`ubuntu-latest` machine with 4 logical cores and 2 workers) the step "Run
the tests" took 14 s to 21 s. Before it, each machine spent 26 s to 36 s
getting ready, most of it installing the browser. Every shard pays that
again. So `.github/workflows/shards.yml` runs only by hand: three shards
would add two machines' worth of getting ready to save at most the 14 s
to 21 s of tests. Shard when the tests take much longer than getting a
machine ready.

## What the runs share

Accounts of their own (per worker, per shard) split the data. Five things
stay shared by every worker of every run, and each needs its own answer:
own it (a copy per run or per worker) or ration it (fewer workers at
once). A run can be only as wide as the narrowest thing its workers share.

| Shared thing        | How it fails                                   | The way out                                    |
| ------------------- | ---------------------------------------------- | ---------------------------------------------- |
| Folders             | Two runs in one checkout delete each other's   | `--output` and report folders of its own       |
| Ports               | A second server on a port fails to start       | One copy per machine, or port 0 (any free one) |
| The database        | Connections run out; a reset breaks the others | A database of its own for a run that resets it |
| Another's limit     | 429 above it, counted for every worker at once | A virtual service; a project with `workers: 1` |
| The shop's capacity | Slower answers; timeouts only under load       | Measure where more workers stop paying         |

Two shards at once in one folder, after the accounts were split, on the
machine of "The baseline" (11 December 2026): shard 2 had 6, 4 and 6 red
tests in three runs, each with `ENOENT` when its trace was saved. Each
worker process keeps its traces in `test-results/.playwright-artifacts-<n>`,
`<n>` its `workerIndex`, and deletes the folder when it ends; both runs
count from 0. With `--output=test-results/shard-1` and `shard-2`: 38
passed in both, three runs out of three.

The whole suite against a local ShopLab by number of workers, the middle
of three runs (the spread in brackets). Requests is the time all tests
waited for the shop's answers, added up:

| Workers | Wall time          | Requests |
| ------- | ------------------ | -------- |
| 1       | 34.1 s (33.4–38.5) | 9.6 s    |
| 2       | 18.4 s (18.3–18.9) | 9.6 s    |
| 4       | 11.6 s (11.6–11.7) | 9.7 s    |
| 6       | 9.6 s (9.4–10.4)   | 9.8 s    |
| 8       | 9.2 s (9.2–9.4)    | 10.0 s   |
| 12      | 9.0 s (8.9–9.3)    | 11.0 s   |
| 16      | 9.2 s (8.8–9.7)    | 11.8 s   |
| 24      | 10.8 s (10.6–11.7) | 15.3 s   |

Past 8 workers, more workers buy nothing here, and at 24 the run is
slower: the shop and the tests share this machine's cores. Against the
services with the gateway limited to 0.05 of a processor
(`docker update --cpus 0.05 shoplab-services-gateway-1`), `tests/api`
ten times over without `@SV-10` took 24.2–30.1 s with 1 worker,
16.9–21.1 s with 4 and 15.4–21.1 s with 12; with `--timeout=3000`, 24
workers had 19, 83 and 24 red tests of 201, and 2 workers 0, 0 and 2.

## The price of setup

Every piece of setup has a price and a scope: it runs once per test,
once per worker process, or once per run. Move a piece to a wider scope
only when no test changes what it makes.

| Scope      | How it is written                                  | Its price is paid                              |
| ---------- | -------------------------------------------------- | ---------------------------------------------- |
| Per test   | A fixture (the default) or `beforeEach`            | In test time, shared out among the workers     |
| Per worker | A fixture with `{ scope: "worker" }`               | Once by each worker process, in its first test |
| Per run    | A setup project (`dependencies`), or `globalSetup` | In wall time: no test runs until it ends       |

`npm run profile` prints "Where the setup goes": the fixtures, and the
named steps inside them, that took longest.

On the machine of "The baseline" (11 December 2026), three runs each:
the `customer` fixture took 8.6 s to 9.8 s of setup, and 6.9 s to 7.4 s
of that was placing what an earlier test had left in the cart, so it
could be cancelled. The tests that left it were the 11 checkout tests
the shop refuses: they fill a cart, the order is refused, the cart
stays full. An order takes the shop about 0.6 s, and the next test on
that worker paid for it.

Those 11 tests now share the worker's **kept cart** (the `keptCart`
fixture): an account of the pool, role `kept-cart`, whose cart holds one
Desk Mat. A worker fixture signs it in once and fills the cart only
when it does not hold exactly one Desk Mat, so later runs only read it.
After each test the fixture checks that the cart still holds one Desk
Mat; a test that changed it is red there, and takes the `customer`
fixture instead. Without that check, the refused-order tests stay green
on an empty cart: the shop checks the form before it looks at the cart.

| Measure              | Before           | With the kept cart |
| -------------------- | ---------------- | ------------------ |
| 6 workers: wall time | 9.8 s to 10.8 s  | 9.3 s to 10.1 s    |
| 6 workers: test time | 37.0 s to 37.7 s | 29.2 s to 31.2 s   |
| 6 workers: setup     | 15.3 s to 16.2 s | 8.5 s to 9.8 s     |
| 2 workers: wall time | 18.4 s to 18.9 s | 15.7 s to 15.8 s   |
| 2 workers: setup     | 11.8 s to 12.0 s | 5.5 s to 5.6 s     |

Three runs before; with the kept cart, nine runs with 6 workers and
three with 2.

With 6 workers the wall time falls least: the busiest lane holds the
checkout tests and the journey, and sets the wall time. With 2 workers
(as on CI) each lane carries more of the saving.

A worker fixture has one more price. Playwright reuses a worker process
only for test files whose worker fixtures are the same. Files that
import `test` from `@playwright/test` have no `keptCartState`, so a lane
that moves between them and the fixture files starts a new process:
"Other worker fixtures" in the profile, 6 of 14 processes, each about
0.3 s of its lane's time.

The `customer` fixture still signs in before each test: 28 sign-ins
took 1.1 s in all, and a test that signs out ends the session it signed
in with, so a session kept for the worker would end with it. The seed
project takes 0.6 s to 0.7 s once per run, and every shard pays it
again; no test runs until it ends.

## Runtime costs

A page test pays four prices besides its own steps, each at its own
scope:

| Price                | Paid                       | On this suite                                              |
| -------------------- | -------------------------- | ---------------------------------------------------------- |
| Browser launch       | Once per worker process    | 78 ms to 94 ms; 4 launches with 2 workers, 8 with 6        |
| A context and a page | Once per test              | 3 ms to 7 ms and 38 ms to 51 ms; 23 ms to 47 ms to close   |
| A navigation         | Once per page a test opens | 35 ms to 55 ms to `load`; about 0.3 s on the deployed shop |
| What the page loads  | With every navigation      | 15 or 16 requests, all from the shop, about 150 KB         |

Measured on the machine of "The baseline" (11 December 2026), three
runs of one Desk Mat test, and the profile. Timed alone in a script:
Chromium's headless shell launched in 70 ms (8 launches; the first took
243 ms), Chromium's new headless mode in 166 ms, WebKit in 145 ms,
Firefox in 443 ms; a new context in 1 ms, a new page in 31 ms.

Decisions:

- **A context per test stays.** It gives each test its own cookies, so
  its own cart, and it is the cheap part. One page shared by the three
  cart-line tests would save two contexts and pages, about 0.2 s, and
  it turned one of them red: it found the line another test had left in
  the cart.
- **The trace stays `retain-on-failure`.** It records every test and
  keeps only the failed ones: the first red's evidence, which a rerun
  cannot give back. With 6 workers the whole suite took 9.9 s to
  10.2 s with it and 9.4 s to 9.5 s with `--trace=off` (three runs
  each, by turns); with 2 workers, as on CI, 15.5 s to 16.0 s against
  15.3 s to 15.4 s. The price grows with how busy the machine is: other
  runs that day paid 0.4 s to 1.5 s with 6 workers. About half of it is
  the DOM snapshots (`snapshots: false` alone: 9.7 s to 9.8 s). For a
  quick run on your own machine, add `--trace=off`.
- **`waitUntil` stays `load`.** An earlier one moves the wait from
  `page.goto` to the next check; it does not remove it. From `goto` to
  the Desk Mat page's heading: about 69 ms here whatever the
  `waitUntil`, about 0.5 s on the deployed shop (498, 490 and 481 ms
  for `load`, `domcontentloaded` and `commit`).
- **Nothing is blocked.** `npm run page-requests` shows only the shop's
  own scripts, styles, data and one picture of under 1 KB, drawn after
  the page's data arrives, so `load` does not wait for it. Blocking the
  pictures changed nothing measurable (34 ms against 35 ms to `load`
  here, 304 ms against 296 ms on the deployed shop). Block a resource
  when it is large or slow, comes from a host the tests do not test,
  and no check reads it.

## Running fewer tests

A **selection** runs only the tests a change can break. It is a guess,
made before the run, and each way of making it sees some changes and
misses others:

| Selection by  | How                        | It sees                               | It misses                                        |
| ------------- | -------------------------- | ------------------------------------- | ------------------------------------------------ |
| Changed files | `--only-changed=<ref>`     | The suite's code, through its imports | Files a test reads but does not import; the shop |
| Tags          | `--grep "@SL-4\b"`         | The story a change names              | A test with a wrong tag, or with no story tag    |
| Owner         | `npm run owners -- <name>` | The files a person answers for        | A test of the change kept in someone else's file |

What `--only-changed` picked for a change to one file, at `l2-m07-l6`,
on the machine of "The baseline" (11 December 2026). The counts include
the `seed` and `setup` tests, which every run with a test in it runs:

| Changed file                                   | Tests picked |
| ---------------------------------------------- | ------------ |
| `tests/ui/cart.spec.ts`                        | 8 in 3 files |
| `components/cart-table.ts`                     | 13 in 6      |
| `pages/product-page.ts`                        | 44 in 12     |
| `api/cart-api.ts`                              | 80 in 22     |
| `config/settings.ts`                           | 81 in 24     |
| `playwright.config.ts`                         | 0            |
| `config/web.env`                               | 0            |
| `test-data/office-list-from-a-spreadsheet.csv` | 0            |

A page client picks 42 of the 44 UI tests: `fixtures/pages.ts` imports
every page client, and every UI test but the two in
`tests/ui/account.spec.ts` imports the fixtures. The import graph
knows files, not which function a test calls. The last three are read
from disk while the suite runs, not imported, so a change to them
picks nothing; a change to the shop is not in this repository at all.

Tags pick by story: `--grep "@SL-4\b"` picks 13 cart tests and the seed
and setup. Twelve tests carry no story tag, on purpose: six check no
story's rule (lesson 1.8.5), five check the suite's own healers, and the
journey checks that the pages join up. No selection by tag runs them.
The `\b` ends the tag: `--grep "@SV-1"` also picks `@SV-10`.

Every test file has one owner, in `config/owners.ts`; `npm run owners`
checks it and `npm run owners -- Kofi` runs Kofi's files. A red in the
full run goes to the owner of its file.

Every selection has the full run behind it. `.github/workflows/tests.yml`
runs every test on every pull request, every push to `main` and every
night; only the burn-in selects (changed files, ten times each). A red
in the full run that a selection did not run is a fault in the
selection: a missing tag, a file read but not imported, a file with the
wrong owner.

With 2 workers, as on CI (three runs each, 11 December 2026): the whole
suite 15.5 s to 16.2 s; `--grep "@SL-4\b"` 2.5 s to 3.1 s, more than
half of it with no test running while the run starts; `npm run owners --
Kofi` 2.9 s to 3.4 s; the burn-in of a change to `tests/ui/cart.spec.ts`
9.9 s to 10.3 s (62 tests), and of a change to `pages/product-page.ts`
1.5 minutes (422 tests, two runs).

Decision: a pull request keeps the full run. On CI it takes about 19 s
of a job of about 70 s, so a selection there would save little and
miss what the tables show. Select on the pull request only when the
full run no longer fits its time budget; then run everything on the
merge and every night, and read each red there as a question for the
selection too.

## Speed against money

Two clocks run on every pipeline. **Wall time** is what a person waits
for. **Billed minutes** are what the repository's owner pays for:
GitHub bills every job on its own, from its start to its end, rounded
up to the next whole minute. A skipped job bills nothing, and a re-run
bills every attempt again (GitHub's billing rules on 11 December 2026;
they may change).

`npm run minutes -- <owner>/<repository> <run>` prints a run's jobs,
their time, the time their test steps took, and the minutes each one
bills. For run 48843605514 (a push, 11 December 2026):

| Job        | Time       | Tests | Billed |
| ---------- | ---------- | ----- | ------ |
| test       | 1 min 10 s | 26 s  | 2 min  |
| quarantine | 32 s       | 2 s   | 1 min  |
| burn-in    | skipped    |       | 0 min  |

Three billed minutes for 28 seconds of tests. The rest is getting each
machine ready (packages, the browser) and the part of the last minute
nobody used. Over the suite's first 127 runs (7 to 11 December 2026):
157 jobs ran for 3 h 5 min, billed 246 minutes, and their test steps
took 23 minutes.

This repository is public, so its standard runners cost nothing.
Prices and runner sizes from GitHub's documentation, "GitHub Actions
billing", "Actions runner pricing" and "GitHub-hosted runners",
checked on 11 December 2026; GitHub changes them, so check those pages
before you rely on them:

| Runner                       | Cores          | Per minute, private |
| ---------------------------- | -------------- | ------------------- |
| `ubuntu-latest`, public      | 4              | free                |
| `ubuntu-latest`, private     | 2              | $0.006              |
| Linux 4-core (larger runner) | 4              | $0.012              |
| Linux 8-core (larger runner) | 8              | $0.022              |
| GitHub Free, included        | $12 of minutes | about 2,000 minutes |

Larger runners need the Team or Enterprise Cloud plan, and are billed
in public repositories too. A job's `timeout-minutes` defaults to 360:
the 15 in `tests.yml` caps what a hung job can bill.

Playwright's default is half the machine's logical cores (`--workers`,
"default: 50%"): 2 workers on a public `ubuntu-latest`, 1 on a private
one. The same workflow is slower on a private repository unless the
config names the workers.

What each lever costs, on the machine of "The baseline" (11 December
2026, three runs each, local shop):

| Lever                       | Wall time                                             | What it costs                                    |
| --------------------------- | ----------------------------------------------------- | ------------------------------------------------ |
| More workers on one machine | 2 workers 15.5–15.7 s, 4: 10.3–11.7 s, 6: 8.5–9.5 s   | Nothing, up to its cores and the shop's capacity |
| Setup at a wider scope      | 2 workers 18.5–18.9 s at `l2-m07-l1`, 15.5–15.7 s now | Code and a ready check (2.7.5)                   |
| Fewer tests (a selection)   | `@SL-4` 2.5–3.1 s                                     | A full run behind it (2.7.7)                     |
| More machines (shards)      | Slowest shard 7.0–7.7 s of 10.1–10.7 s                | Each shard bills its own minutes (2.7.3)         |
| A bigger machine            | Not measured on GitHub                                | A larger runner: 2 to 3.7 times the rate         |

Decision: nothing is bought. On 11 December 2026 the pull request's
test job took about a minute, far inside the ten-minute budget (lesson
1.10.6), and most of that minute was getting ready, which no lever
above shortens. That number is as old as its measurement: Module 9
added jobs beside it, so read the run's **Total duration** on GitHub
before you rely on it (`docs/level-2-checklist.md`, line 7). Free
speed first: workers up to the cores, setup at the widest safe scope,
then a selection with the full run behind it. Pay for machines only
when the run is over its budget, and price it first: billed minutes ×
the rate × runs a month.

### Halving the wall time

Module 7's project step: profile the suite, then halve its wall time.
The start is `l2-m07-l1` with 2 workers, as on CI. Three runs of each
on the machine of "The baseline", 11 December 2026, local shop:

| Run                  | 1 worker    | 2 workers   | 4 workers   | 6 workers  |
| -------------------- | ----------- | ----------- | ----------- | ---------- |
| Start, `l2-m07-l1`   | 34.0–34.1 s | 18.5–18.9 s | 11.7–12.2 s | 9.6–10.0 s |
| End of Module 7, now | 27.2–29.2 s | 15.5–15.7 s | 10.3–11.7 s | 8.5–9.5 s  |

Half of the start is 9.3 s. The module's code (mostly the kept cart,
2.7.5) took about 3 s off at 2 workers. The rest of the half comes from
lanes: 6 workers reach it in one run of three (8.5 s) and miss it by
0.1 to 0.2 s in the other two; 4 workers do not. On this machine the
lanes are free: it has 12 logical cores and runs 6 workers by default.
On CI they are not: 6 workers need a runner with 6 logical cores or
more, a larger runner with 8, which is billed on any repository. For
about 6 seconds less in a job of about 70, nobody waits, so the
pipeline keeps its runner.
