# The Level 2 checklist

The whole framework, read against what Level 2 of the course promises:
a framework for a product, its tools chosen on evidence. Read it at the
end of every module, and before you call the framework done.

`docs/level-1-checklist.md` still holds, and comes first. This list
adds Level 2's promises, one line each, in the order the level makes
them.

Every line has its evidence, and the evidence can say no: break the
line once, and watch the evidence change. A framework keeps its
promises in three places, so its evidence comes from three places:

- **A command** you run on the code today.
- **A record** the pipeline or the team keeps: a run, the history of
  main, an issue with an owner and a date, a decision or a map in
  `docs/`.
- **A setting** on GitHub, read on its own page.

Where the promise is a written decision or map, the document is its
record. Where a document describes a promise kept somewhere else, such
as a setting or a duration, it is not evidence that the promise is
kept. A number in a document is as old as its measurement: measure it
again.

## 1. Level 1's checklist still holds

- [ ] Every line of `docs/level-1-checklist.md` passes, with its own
      evidence.
- [ ] The tests this computer skips run on GitHub: the `services` job
      runs the tests that need the services, and the `visual` job runs
      the visual tests. Every other skipped test is a question.

## 2. Each risk is tested at the cheapest level that can catch it

- [ ] In `shoplab-services`, every risk of `docs/risk-register.md` has
      a row in `docs/test-map.md`: a level and the test there, or a gap
      with its reason.

## 3. One architecture, and only the patterns that pay

- [ ] `npm run lint` passes. Its rules keep each layer to what it may
      use, and keep every setting in `config/settings.ts`.
- [ ] `docs/decisions/` says why this architecture and this test data,
      and what was rejected. Each row of `docs/patterns.md` names the
      problem its pattern removed.

## 4. Every test has its own data, in parallel

- [ ] `npx playwright test --repeat-each=2 --workers=8` passes: each
      worker signs in to an account of its own, and each test makes the
      data it checks.

## 5. Nothing is left to chance

- [ ] The suite stays green with each dial of `docs/determinism.md`
      turned: `npx playwright test --shuffle`, and a run with another
      time zone, such as `TZ=Pacific/Kiritimati`.
- [ ] `docs/stability-audit.md` has no finding left open.

## 6. The flake rate stays near zero

- [ ] `npm run quarantine` passes.
- [ ] `npm run record-runs -- 10`, then `npm run flake-rate`: no test
      is flaky on this computer.
- [ ] Every red since the last review has its record, the ones that
      closed themselves too: a retry's green, or a run someone re-ran
      (its page says **Re-run triggered**). Each is on an open issue
      with an owner and a date that has not passed. For main,
      `npm run notify -- --replay origin/history` lists them.

## 7. Feedback stays inside its time budget

- [ ] The last pull request's run fits the ten minutes of
      `docs/speed.md`: read **Total duration** on its page, from its
      first job to its last.

## 8. The team owns the pipeline

- [ ] On GitHub, **Settings**, then **Rulesets**: a ruleset on the
      default branch requires every check `docs/pipeline.md` names.
      Without it, a red pull request can still be merged.
- [ ] The branch `history` has a night run from the last two days.
- [ ] A pull request's run has the jobs `visual`, `load` and
      `security`; the `test` job runs the accessibility checks, and
      the `services` job runs the test of an order's event and its row.

## 9. Its tools were chosen on evidence

- [ ] `docs/tool-choice.md` has the gates and weights, written before
      the evidence, the trial's scores, the decision, and when to look
      again.
- [ ] The suite runs one UI tool: `legacy/` is gone, and
      `docs/migration.md` shows each old test's parity, or why it was
      deleted.
- [ ] `npm run tool-facts --` with every package in `package.json`
      passes the licence and lifetime gates, or each package that fails
      has an issue with its owner and its exit.
