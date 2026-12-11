# Triage

Who looks at a red run of main, and by when (lesson 2.8.5). The
notice (`docs/pipeline.md`, "The report") tells everyone that main is
red. This page says who acts.

A red is **triaged** when it has three things:

- **A kind**: where the cause sits. Product, test, environment or
  data (lesson 1.9.3), or flaky (Module 6) when the same commit passes
  again.
- **An owner**: one person, by name, who repairs it.
- **A date**: when it is repaired, quarantined or reported.

Triage sorts. The owner repairs.

## Who

- **The person on duty** triages every red of main: the merges and the
  nights. One person a week, Monday to Sunday, in the order of
  `rota` in `config/triage.ts`. A red goes to whoever is on duty when
  it is due.
- **A test's owner** is in `config/owners.ts` (lesson 2.7.7). The
  notice names the owner of each test that was not green.
- **A pull request's red** is its author's. Nobody triages it: it never
  reached main.

## When

| What                                                                   | By when                           |
| ---------------------------------------------------------------------- | --------------------------------- |
| A red of main in the working day, 08:00 to 16:00 UTC, Monday to Friday | Within the hour                   |
| A red of main at any other time                                        | 08:00 UTC on the next working day |
| The history's "Tests that were not green"                              | Every Monday, 08:00 UTC           |

The notice names the person and the time: `triageBy` and `onDuty` in
`config/triage.ts`. The night does not run on time (`docs/pipeline.md`,
"The night is not on time"), so the time comes from the clock, not
from the run.

## How

1. **Which stage and environment ran it?** The notice and the run's
   Summary page say (`docs/pipeline.md`, "The environments").
2. **Is it new?** Look for the test in the history's "Tests that were
   not green".
3. **Does the same commit pass again?** On the run's page, **Re-run
   failed jobs**, once. Green: flaky, so the test's owner takes it
   (`docs/flakiness.md`). Red again: classify it (lesson 1.9.3).
4. **Write the record** on the notice, as a comment:

   ```text
   Kind: flaky (green on its retry, same commit).
   Owner: Kofi. Issue: #23. By: 14 December: a smoke test.
   ```

   A kind that needs work gets an issue for the owner, so the record
   outlives the notice.

| Kind        | Owner                                                       | By when                                      |
| ----------- | ----------------------------------------------------------- | -------------------------------------------- |
| Environment | The person on duty: rerun, and tell whoever runs it         | Today                                        |
| Data        | The test's owner: data the test makes itself                | This week                                    |
| Test        | The author of the change that broke it, or the test's owner | Today: main waits                            |
| Product     | The shop's team, through a bug report (lesson 1.9.6)        | The report today                             |
| Flaky       | The test's owner: repair, or quarantine (lesson 2.6.8)      | A smoke test today; any other within 14 days |

## Every Monday

The person on duty opens the branch `history` and reads "Tests that
were not green". A test in two or more of the last 30 runs with no
open issue gets one, for its owner, with a date. A red that closed
itself is still a red: green again is not triaged.
