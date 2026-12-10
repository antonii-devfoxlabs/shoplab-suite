# The stability audit

The review checklist (`docs/review-checklist.md`, "Will it pass
tomorrow?") reads one change. This audit reads the whole suite at
once: it turns every dial on every test, and reads every test file
against the questions below (lesson 2.5.10). Run it at the end of a
module of work, and before a release.

Each finding gets a row in the audit, and a change that closes it.
A finding is closed when its question gets a yes again.

## The checklist

Questions 1 to 6 are answered by a run: each must end with every test
passed, or skipped with a reason. Run them one at a time, from a green
run. Questions 7 to 12 are answered by reading the test files.

| #   | Question                                                               | How to check                                                                   |
| --- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1   | Does every test pass in any order?                                     | `npx playwright test --shuffle`                                                |
| 2   | Does every test pass beside the others, many times?                    | `npx playwright test --repeat-each=3 --workers=8`                              |
| 3   | Does every test pass on the second run, with what the first left?      | Run the suite twice                                                            |
| 4   | Does every test pass on another clock and in another language?         | `TZ=UTC npx playwright test`, then `LC_ALL=de_DE.UTF-8 npx playwright test`    |
| 5   | Does every API test pass, or skip with a reason, on the services?      | `SHOPLAB_ENV=services npx playwright test tests/api`, with the services up     |
| 6   | Does the suite's own check pass?                                       | `npm run check`                                                                |
| 7   | Does each test check only data it made, or read first?                 | Search the tests for product, customer and order names                         |
| 8   | Does each wait end on a sign, never after a fixed time?                | The lint refuses `setTimeout` and `waitForTimeout`; read every `expect.poll`   |
| 9   | Does each check read a promise of the requirements or the API docs?    | Read each `expect` against `/docs/requirements` and `/docs/api`                |
| 10  | Does each random value come from the `random` fixture?                 | The lint refuses `Math.random()`; read every list that is compared as it comes |
| 11  | Does each test check one behaviour, and make the rest through the API? | Read each test that walks more than one page                                   |
| 12  | Does every heal propose its change, never end green?                   | Search for `firstThatFinds`, `bestMatch`, and `catch` around a locator         |

## The audit of 10 December 2026

The suite at the end of Module 5, before this audit, against build 1.0
on this computer and the services at the tag `l2-m05` (lesson 2.5.10).

| Question | Before                          | Finding                                                                          | Closed by                                                                  | After                  |
| -------- | ------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------- |
| 1        | 67 passed, 11 skipped           | None                                                                             |                                                                            | 66 passed, 11 skipped  |
| 2        | 197 passed, 33 skipped          | None                                                                             |                                                                            | 194 passed, 33 skipped |
| 3, 4, 6  | 67 passed, 11 skipped, each     | None                                                                             |                                                                            | 66 passed, 11 skipped  |
| 5        | 19 failed, 1 skipped, 18 passed | Each test with a customer signs in on a shop that has no accounts, and gets 404  | `skipWithoutAccounts` in `helpers/customers.ts`                            | 20 skipped, 18 passed  |
| 7        | One test names Travel Pillow    | "choosing Travel shows only Travel products" checks a product it did not make    | The test reads a Travel product through the API first                      | Passes                 |
| 9        | One test reads no promise       | "shows its three offers" checks words on the home page that no document promises | The test is removed; the promised free-delivery line keeps its test (SL-6) | One test fewer         |
| 8, 10–12 | Read                            | None                                                                             |                                                                            |                        |
