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
