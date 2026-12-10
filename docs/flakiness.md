# Flaky tests

How the suite finds, measures and removes flaky tests: tests that are
green or red with nothing changed (Level 1, lesson 9.5). Each part
comes from a lesson of Module 6.

## Measuring: the flake rate

- **Flake**: one red verdict of a test, on code where the same test
  also passes.
- **A test's flake rate**: its reds divided by its runs, all on the
  same code. "3 of 10" is a flake rate of 30%.
- **A run's red rate**: the runs of the whole suite that ended red,
  divided by all runs. A run is green only when every test in it is
  green, so many small flake rates add up to a large red rate.
- **Only one version of the code**: a history mixes runs of one commit,
  with no change between them. A test that one commit broke and the
  next fixed is not flaky. `npm run flake-rate` refuses a history of
  two versions.
- **A count with no reds is not a zero rate**: no red in N runs says
  the rate is probably below 3 in N (with 95% confidence). Ten green
  runs leave room for a test that is red almost one run in three.

How to measure:

```bash
npm run record-runs -- 10
npm run flake-rate
```

`record-runs` runs the suite ten times and keeps each run's verdicts in
`run-history/` (not committed). `flake-rate` prints the run history:
the row of the whole run, then one row for each test that was red at
least once, with its count. `npm run record-runs -- 10 --add` adds ten
more runs to the same history; `npm run record-runs -- 10 <file>` runs
one file's tests only.

## What flakiness costs

Each red run that had no real defect in it costs the team:

- the minutes of the person who opens it, reads it and decides it was
  a flake;
- the minutes of a second run, and everyone who waits for it;
- a little trust: after enough of them, a red is rerun without being
  read, and a real defect goes through with the flakes.

Write it down a week at a time: red runs with no defect × (minutes to
look + minutes to wait for a second run). The trust has no number; the
minutes make the case for fixing the flakes first.

## Detecting: more runs of the same code, aimed

A history of whole runs finds a flaky test slowly: most of each run
goes to tests that are always green. Three ways get more runs of one
version of the code, aimed where a flake is likely:

- **Repeat runs**: many runs of the few tests you suspect, not a few
  runs of all of them. `npx playwright test <file> --repeat-each=30`.
  To see a test that is red one run in N with a chance of 95%, repeat
  it about 3 × N times.
- **Burn-in**: before a pull request is merged, every test it adds or
  changes runs ten times. On GitHub the `burn-in` job does it, after
  the test job is green. On your computer, name the branch you will
  merge into:
  `npx playwright test --repeat-each=10 --only-changed=upstream/main`.
  Without that ref, `--only-changed` takes only the changes you have
  not committed: on a clean branch it runs nothing and passes.
- **The passed-on-retry flag**: on GitHub every run gives a red test
  one retry, on the same commit. A test that is red, then green, is
  reported `flaky`, and `--fail-on-flaky-tests` keeps the run red. Read
  the flaky tests in the report; never let the retry's green close the
  red.

Repeats run side by side in one run, so a test that shares something
with other tests also meets its own copies: a repeat run finds a flaky
test, and `npm run record-runs` measures its rate. A green burn-in is
not a zero rate: ten greens leave room for one red in three, on that
machine, at that hour.

## Diagnosing: from a signature to a cause

A red says that a test failed, not why. Where and when it goes red
says much more. That pattern is the test's **signature**: a condition
that every red run had and some green run did not. A condition that
every run had, red or green, says nothing.

| Signature                          | The hidden input it points at                     | Confirm it with                        |
| ---------------------------------- | ------------------------------------------------- | -------------------------------------- |
| Only in parallel                   | Concurrency: something tests share                | `--workers=1`                          |
| Only in the pipeline               | Environment: zone, locale, speed, a fresh machine | The pipeline's setting on your machine |
| Only on the first run              | Something an earlier run leaves behind            | Delete it, run twice                   |
| Only at midnight                   | Time: two clocks on two dates                     | `TZ=` a zone already on the next date  |
| None: anywhere, about one run in N | Data chosen at random                             | `SHOPLAB_SEED=<a red run's seed>`      |

How to confirm one:

- Record two histories of the same code, one condition apart:
  `npm run record-runs -- 10 <file>`, then the same with the one
  condition changed (`--workers=1`, or `TZ=…` in front). Read both
  with `npm run flake-rate`.
- The signature holds when the reds follow the condition: there with
  it, gone without it. If the reds stay either way, look elsewhere.
- Ten green runs without the condition count only for a test that
  was red often with it. For a rarer red, run about 3 × N times
  (Detecting, above).
- The pipeline is always a first run on a fresh machine, in UTC, at
  its own hour. To bring "only in the pipeline" home, set the one
  condition the pipeline has and your machine has not.

A signature names the kind of cause. The line that causes it comes
next.

## Diagnosing: from a cause to its line

First make the red come when you want it, with the condition the
signature names. Then each tool answers one question:

| Question                                   | Tool                 | How                                          |
| ------------------------------------------ | -------------------- | -------------------------------------------- |
| What did the red test do and see?          | Its trace            | `npx playwright show-trace <trace.zip>`      |
| What did the other side do at that moment? | A log line each side | `console.log` with the time; never committed |
| Which test, run before it, turns it red?   | Order bisection      | `npm run find-polluter -- <file>:<line>`     |

- **A trace shows one test.** It keeps the requests and pages of the
  red test only. Who changed what it read is in another test's
  steps: log both sides, with the time and the test's title, and run
  until it is red again.
- **Only after one other test.** Green on its own, red after a
  certain test, and red every time with `--workers=1` when that test
  runs first. Tests of one worker share its memory (a module's
  variables, a cache) and anything they leave on the shop.
- **Order bisection** runs the red test after half of the tests that
  run before it, keeps the half that turns it red, and halves again.
  Always with one worker: with more, the two tests may run in two
  workers, and the half that holds the polluter looks innocent.

## Diagnosing: speed

Two signatures are about speed. Turn one dial at a time, as for any
signature, and record a history with it and one without it.

| Signature                 | Dial                      | How                                                             |
| ------------------------- | ------------------------- | --------------------------------------------------------------- |
| Only under load           | Many tests at once        | `--repeat-each=<N> --workers=<several times your cores>`        |
| Only on a slow network    | Every request of the page | `Network.emulateNetworkConditions` with a `latency`, in a probe |
| Only when one answer lags | One request of the page   | `page.route` that waits before `route.continue()`, in a probe   |

- **Stress first, then throttle.** Load changes many things at once
  (the browser, the runner, the shop). If load does not move the red,
  slow the network; if a slow network moves it, aim the delay at one
  request to find which one.
- **A throttle slows everything.** A latency on every request also
  slows the page load, so tests with ordinary timeouts go red too.
  A delay on one answer turns red only the tests that wait for it
  with too little time.
- **Probes are never committed.** Put the `beforeEach` in the file
  for the diagnosis, then `git restore` it.

## Repairing: remove the variance, do not widen the wait

A flaky test reads a hidden input that varies from run to run. A
**repair** takes that input away from the test, so the verdict no
longer varies. A **patch** leaves the input where it is and only
changes when the test gives up: a longer timeout, a retry, one
worker, a skip at certain hours.

| Cause                        | The patch               | The repair                                                  |
| ---------------------------- | ----------------------- | ----------------------------------------------------------- |
| Data two tests share         | One worker, longer wait | Each test its own data: a new page's cart, its own customer |
| A list a worker keeps        | Run the tests in order  | Keep it read-only; sort or change a copy (`toSorted`)       |
| The machine's clock and zone | Skip it near midnight   | Take the day from the shop's own time, in the page's zone   |
| Data picked at random        | Fix one lucky seed      | Pick only from values the shop promises to take             |
| A time budget the test made  | A longer timeout        | Check what the page shows, with the suite's one budget      |

- **A repair is proven with its dial on.** Record ten runs with the
  condition the signature names, before and after the change, on
  one commit each. Red before and green after is the proof; green
  before and after proves nothing.
- **A longer timeout moves the edge, nothing more.** It turns a red
  green only when the cause is speed, and then only until a slower
  day. A race, a wrong day or an out-of-stock product stays red
  however long the test waits.
- **Only the shop's documents set a time budget.** A test checks
  what the shop promises. A promise about speed belongs in a speed
  check, against the requirement that makes it.

## Retrying: to detect, never to pass

A retry runs a red test again with its dial turned down. Playwright
throws away the worker of a failed test and runs the retry in a new
one, where no earlier test ran; the `random` fixture takes a new seed;
the test's neighbours have finished. So the retry passes, and the
cause stays where it was.

| Signature                 | What the retry changes           | Hidden by one retry, here |
| ------------------------- | -------------------------------- | ------------------------- |
| Only after one other test | A new worker, where it never ran | Every time                |
| Only in parallel          | Its neighbours have finished     | In 3 runs of 3            |
| None: a random pick       | A new seed                       | 7 reds of 10              |
| Only at midnight          | A few seconds: still that date   | Never                     |

A retry is fair only where it cannot turn a red verdict green:

| Retry                               | Fair when                                              |
| ----------------------------------- | ------------------------------------------------------ |
| `--retries=1 --fail-on-flaky-tests` | Always: the run stays red, and the report says `flaky` |
| Re-run a job of the pipeline        | It failed before any test ran: checkout, install       |
| Send a request again (`maxRetries`) | The connection dropped before the shop answered        |

- **No `retries` in `playwright.config.ts`.** A retry that turns a run
  green hides the cause, and it hides a real defect that comes and
  goes: with one search in three failing, `retries: 2` leaves a run
  red about once in 27 runs. A customer meets it in every third search.
- **A real red costs a wait per try.** A check that times out after
  5 seconds, retried twice, is red after three timeouts, not one.
- **Re-run a job only when no test gave a verdict.** A red test is
  read, and a flaky one is counted with `npm run record-runs`. Never
  re-run a job until its tests are green.

## Quarantine: out of the verdict, not out of sight

A flaky test that cannot be repaired today keeps every pull request's
run red: with `--fail-on-flaky-tests` one red is enough, and
no retry is there to hide it. **Quarantine** takes it out of the run's
verdict and keeps it running where its owner can read it:

- **It still runs.** The `quarantine` job runs every quarantined test
  ten times on every pipeline run. A red there never turns the run red
  (`continue-on-error`), and the job's report keeps it.
- **It has an owner**: one person, by name, who repairs it. Not a team.
- **It has an issue**: what is known so far, its history, its
  signature if one was found.
- **It has a date**: the day it leaves the quarantine, at most 14 days
  ahead. Repaired by then, or deleted.

A test is in quarantine when it has the tag `@quarantine` and three
annotations, written beside its title:

```ts
test(
  "a page of five products holds five products",
  {
    tag: "@quarantine",
    annotation: [
      { type: "owner", description: "Lena" },
      { type: "issue", description: "<the issue's address>" },
      { type: "until", description: "2026-12-24" },
    ],
  },
  async ({ request, random }) => {
```

`npm run quarantine` checks every one, and `npm run check` and the
pipeline run it. It is red when a test has no owner, no issue or no
date, when its date has passed or is more than 14 days away, when a
smoke test is quarantined, or when more than three tests are.

| Step                   | Who                         | What                                                             |
| ---------------------- | --------------------------- | ---------------------------------------------------------------- |
| A test turns out flaky | Whoever reads the red first | Repair it today if you can (Repairing, above)                    |
| It cannot wait a day   | The same person             | Quarantine it: owner, issue, date, in one pull request           |
| Every pipeline run     | The `quarantine` job        | Ten runs of it, in the job's report                              |
| Before the date        | The owner                   | Repair it, prove it with its dial on, remove the tag             |
| The date has passed    | `npm run quarantine`        | Red on every run, the nightly one too, until it leaves           |
| No repair is possible  | The owner                   | Delete it, and open an issue for the check that is now not there |

- **Never quarantine a red that is the shop's.** A test that is red in
  every run since a change of the shop found a defect: report it
  (`docs/bug-report.md`). So did a test whose red varies because the
  shop races ("A flaky product", below). Quarantine is for a test
  whose own input varies.
- **A new date is a new pull request**, with a reason in the issue, and
  only once. A test that needs a third date is deleted.
- **`test.skip` is not a quarantine.** A skipped test never runs, so
  nothing measures it, and nothing says when it should come back.

## A flaky product: a race in the shop

Not every flaky red is the test's fault. A **race** is the shop's:
two things happen at once, the shop does not decide their order, and
the result depends on which one comes first. A test that does what
two customers, or two tabs, may do at once sees the race in some
runs and not in others. Its history looks like any flaky test's.

Ask three questions before you repair anything:

| Question                                        | When the answer is yes                             |
| ----------------------------------------------- | -------------------------------------------------- |
| Is every input the test makes fixed?            | Own data, own cart, a seed, no clock: not the test |
| Could a customer do the same, at the same time? | Two tabs, a second click, a slow network           |
| Did the shop break a promise it made?           | It answered 201 for both, and kept one             |

Three yeses: the flaky red is the shop's, a real bug.

- **Report it** as `docs/bug-report.md` says, with "How often" from a
  history: the race shows in some runs only, and the report says so.
- **Keep the test as it is.** It is the only check that sees the race.
  Making it send the requests one after the other turns it green on a
  shop that still loses a product.
- **Never quarantine it.** The race reaches customers whatever the
  test does; a quarantine only stops the suite from saying so.
- **The repair is the shop's**, and proven like any repair: ten runs
  of the same test before it and after it. In `shoplab-services` the
  cart's requests now take turns (`services/cart/src/cart-turns.ts`).

Example: `tests/api/cart-at-once.spec.ts`, against the services. Red
in 7 of 10 runs of the API tests before the cart's repair, 0 of 10
after it, on 10 December 2026.
