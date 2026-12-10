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
