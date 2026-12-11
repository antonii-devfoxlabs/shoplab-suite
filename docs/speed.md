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
