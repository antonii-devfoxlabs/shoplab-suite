# Triage

Who looks at a red run of main, and by when (lesson 2.8.5). The
notice (`docs/pipeline.md`, "The report") tells everyone that main is
red. This page says who acts.

A red is **triaged** when it has three things:

- **A kind**: where the cause sits. Product, test, environment or
  data (lesson 1.9.3), or flaky (Module 6) when the same commit passes
  again.
- **An owner**: one person, by name, who acts on it. Usually that is
  the test's owner; for the environment it is the person on duty.
- **A date**: when it is repaired, quarantined or reported.

Triage sorts. The owner repairs.

## Who

- **The person on duty** triages every red of main: the merges and the
  nights. One person a week, Monday to Sunday, in the order of
  `rota` in `config/triage.ts`. A red goes to whoever is on duty when
  it is due.
- **Away on your week?** Swap with the next person and change `rota`
  in a pull request, so the notice names who is really there. A red
  still untriaged at its deadline is raised by the next person in the
  rota.
- **A test's owner** is in `config/owners.ts` (lesson 2.7.7). The
  notice names the owner of each test that was not green.
- **A pull request's red** is its author's. Nobody triages it: it never
  reached main.

## When

| What                                                                   | By when                           |
| ---------------------------------------------------------------------- | --------------------------------- |
| A red of main in the working day, 08:00 to 16:00 UTC, Monday to Friday | Within the hour                   |
| A red of main at any other time                                        | 08:00 UTC on the next working day |
| The week's reds and the history's "Tests that were not green"          | Every Monday, 08:00 UTC           |

The notice names the person and the time: `triageBy` and `onDuty` in
`config/triage.ts`. The deadline is a fixed hour on the clock,
not the hour the night is planned for: GitHub can start the night
hours late (`docs/pipeline.md`, "The night is not on time").

## How

1. **Which stage and environment ran it?** The notice and the run's
   Summary page say (`docs/pipeline.md`, "The environments").
2. **Is it new?** Look at the test's row in the history's "Tests that
   were not green": a ● in an earlier run means it failed before.
3. **Does the same commit pass again?** Skip this when the history or
   the run's own retry already answers it. Otherwise, on the run's
   page, **Re-run failed jobs**, once. Green on the same commit: the
   code did not cause it. Many tests with one error, such as a
   timeout: look at the environment first. One test that passed when
   it ran again: flaky, so the test's owner takes it
   (`docs/flakiness.md`). Red again: classify it (lesson 1.9.3).
4. **Write the record** on the notice, as a comment:

   ```text
   Kind: flaky (green on its retry, same commit).
   Owner: Kofi. Issue: #23. By: 14 December: a smoke test.
   ```

   When there is work to do, the owner also gets an issue of their
   own, separate from the notice, so the record outlives the notice.

| Kind        | Owner                                                       | By when                                      |
| ----------- | ----------------------------------------------------------- | -------------------------------------------- |
| Environment | The person on duty: run it again; tell the shop's team      | Today                                        |
| Data        | The test's owner: make the test create its own data         | This week                                    |
| Test        | The author of the change that broke it, or the test's owner | Today: main waits                            |
| Product     | The shop's team, through a bug report (lesson 1.9.6)        | The report today                             |
| Flaky       | The test's owner: repair, or quarantine (lesson 2.6.8)      | A smoke test today; any other within 14 days |

## Every Monday

The person on duty runs `git fetch origin history`, then
`npm run notify -- --replay origin/history`.
It lists every red of main with who triages it and by when. Each red
since last Monday needs a record on its notice: a red that closed
itself is still a red, because green again is not triaged.

Then they open the branch `history` and read "Tests that were not
green". Is a test red in two or more of the last 30 runs, with no open
issue? Then open one for its owner, with a date.
