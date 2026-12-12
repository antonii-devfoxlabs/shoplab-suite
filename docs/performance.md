# Page performance

What the suite's performance tests measure, the budgets they check, and
how much the numbers move from run to run (lesson 2.9.6). The tests are
`tests/performance/pages.spec.ts`, in the project `performance`; the
measuring is `helpers/performance.ts`.

## What is measured

One visit to a page, in a real browser, measured by the browser itself:

| Measure                        | What it says                                                     |
| ------------------------------ | ---------------------------------------------------------------- |
| Time to first byte (TTFB)      | When the first byte of the shop's answer arrived                 |
| First contentful paint (FCP)   | When the first text or picture was drawn                         |
| Largest contentful paint (LCP) | When the largest text or picture was drawn: the page looks ready |
| Layout shift                   | How far parts of the page jumped by themselves; 0 is none        |
| Interaction latency            | From a click to the next frame the page drew                     |

LCP, layout shift and the interaction latency are the measures behind
Google's Core Web Vitals (LCP, CLS and INP). The browser measures them
for real visitors too; these tests measure them in one run, on one
machine. Only Chromium reports layout shifts, so the project runs in
Chromium only.

## The budgets

A budget is a limit for one measure of a page, agreed before the run.
Kofi and the shop's owner took web.dev's "good" values on 12 December
2026 (they may change: check web.dev's pages on each metric):

| Measure             | Budget          | Why                                                   |
| ------------------- | --------------- | ----------------------------------------------------- |
| LCP                 | 2500 ms or less | web.dev's "good" LCP: the page looks ready in time    |
| Layout shift        | 0.1 or less     | web.dev's "good" CLS: nothing jumps under a finger    |
| Interaction latency | 200 ms or less  | web.dev's "good" INP; SL-4: the badge changes at once |

A budget quotes this table. When the table changes, the owner agrees
first, then the test changes in the same pull request. A budget never
comes from the fastest run on a laptop: the next machine is slower.

## The noise

A time measured on a machine that does other work moves from run to run.
To see how much, run the tests ten times and read the spread:

```bash
npx playwright test --project=performance --repeat-each=10
npm run page-metrics
```

The home page's LCP, ten runs each, on 12 December 2026. The Mac is a
MacBook Pro (Apple M2 Pro, 12 cores, 16 GB, macOS 26.5.2) against
ShopLab 1.0 on the same machine; GitHub's runner is the burn-in job of
pull request #37, against the deployed shop:

| Where                               | Median | Fastest to slowest |
| ----------------------------------- | ------ | ------------------ |
| The Mac, the project alone          | 32 ms  | 28 to 68 ms        |
| The Mac, beside 12 workers of a run | 54 ms  | 32 to 108 ms       |
| GitHub's runner, the deployed shop  | 184 ms | 144 to 248 ms      |

Beside the other tests, three runs of ten had medians of 54, 54 and
74 ms, and their slowest runs took 88, 108 and 132 ms. The slowest
run of a fresh browser is often its first page. Layout shift did not
move at all: it measures how far things moved, not how long anything
took. So:

- One worker for the project: two measured pages never load at once.
- A budget far above a healthy run: noise must not reach it. A budget
  of 50 ms, taken from the Mac's fastest runs, failed 1 of 20 page
  tests alone and 9 of 20 beside the other tests; every one of the
  runner's 20 measures was over 100 ms.
- To compare two versions of a page, compare medians of ten runs each,
  on one machine; never two single runs.

## Known findings

- **The catalogue jumps.** Its footer is drawn first, then pushed down
  when the products arrive: a layout shift of 0.12 to 0.13 at the
  desktop size (1280 × 720), over the budget of 0.1. Measured on 12
  December 2026, on the local shop and the deployed one; reported to
  the shop's developers. No test checks the catalogue's layout shift
  until it is fixed: a test that is always red teaches people to
  ignore red.
