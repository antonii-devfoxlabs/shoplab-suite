# The Level 1 checklist

The whole suite, read against what Level 1 of the course promises.
`docs/review-checklist.md` reads one change; this list reads everything
at once. Read the suite against it at the end of every module, and
before you call the suite done.

Every line has its evidence: a command to run, or a file to read. Trust
the evidence, not the colour of the last run. A green run says the
tests passed, not that they are good. And make sure each piece of
evidence can say no: break it once, and watch it change.

## 1. It runs, all of it

- [ ] `npm run check` passes: types, lint rules, layout, every test.
- [ ] The summary counts as many tests as the last line of
      `npx playwright test --list`.

## 2. It finds elements in a way that survives change

- [ ] These two commands print nothing: no place in a list, and no CSS,
      as `docs/locator-strategy.md` asks.

  ```bash
  git grep -n -e "first()" -e "last()" -e "nth(" tests pages components
  ```

  ```bash
  git grep -n ".locator(" tests pages components
  ```

## 3. It waits without a sleep

- [ ] `npm run lint` passes. Its rules refuse `waitForTimeout`,
      `setTimeout`, `page.pause()` and a step nobody awaits.

## 4. Every test controls its own state and data

- [ ] `npx playwright test --repeat-each=2` passes. Each test runs a
      second time, after itself, and meets what its first run left.
- [ ] `fullyParallel: true` is in `playwright.config.ts`, and the
      suite still passes: every test stands on its own.

## 5. The suite is built from page objects

- [ ] Read every line this command prints. None finds a part of the
      page that a page object or a component already holds. Words the
      test expects, such as an error message, stay in the test.

  ```bash
  git grep -n "page.getBy" tests
  ```

## 6. A red test leaves what a diagnosis needs

- [ ] `playwright.config.ts` keeps a trace and a screenshot of every
      failed test, and has `retries: 0`.
- [ ] `docs/bug-report.md` says how to report a red that is the shop's
      fault.

## 7. It runs in a pipeline on every push, in parallel, with a report

- [ ] The last run on the **Actions** tab is green. Its log says how
      many workers ran the tests, and the run kept `playwright-report`.
- [ ] Its counts are the ones you expect. On GitHub, the tests that
      sign up a customer are skipped, unless `SHOPLAB_ALLOW_SIGN_UP` is
      `yes`. Any other skipped test is a question to answer.
