# The pipeline

How the suite's pipeline is built, and what each of its runs proves.
Each part comes from a lesson of Module 8. The workflow is
`.github/workflows/tests.yml`.

## Stages and gates

- **A stage**: a moment in a change's life when the pipeline runs
  checks. The suite has three: the pull request, the merge and the
  night. (In Level 1 a stage was one step of a run, like Install.
  Those are steps and jobs now.)
- **A gate**: what a stage's red sets off. On a pull request, the
  merge stops. On main, new work waits until main is green again. At
  night, a person goes to look. A red that sets nothing off is only a
  report.
- **What a green run proves**: only what ran, against what it ran,
  at that moment. Nothing more.
- **Where a check goes**: the earliest stage whose time budget it fits
  and whose environment can run it. A later stage runs what an
  earlier one cannot afford or cannot see.

| Stage        | Starts on                                         | Runs                   | Against                       | Its red                                       | A green run proves                                        |
| ------------ | ------------------------------------------------- | ---------------------- | ----------------------------- | --------------------------------------------- | --------------------------------------------------------- |
| Pull request | Every push to a pull request                      | `test`, then `burn-in` | The deployed shop, as a guest | Stops the merge, once the checks are required | The change works with main as it was when the run started |
| Merge        | A push to `main` (`my-suite` in a learner's copy) | `test`, `quarantine`   | The deployed shop, as a guest | Holds new work until main is green again      | Main works, with every change merged so far               |
| Night        | 02:30 UTC, often hours late                       | `test`, `quarantine`   | The deployed shop, as a guest | Sends a person to look; no change waits on it | Main still works with the shop as it is that day          |

### Why each stage is there

- **Pull request.** Someone waits for it, so it fits the ten-minute
  budget (lesson 1.10.6). The whole suite fits today, so it runs the
  whole suite. A new push cancels the run of the push before it.
- **Merge.** Two pull requests can each be green and still break main
  together: each was tested against main without the other. The
  merge stage tests main with both. GitHub can close this gap before
  the merge (**Require branches to be up to date before merging**, or
  a merge queue), and each costs another run for every pull request.
- **Night.** The suite's code does not change at night; the shop, its
  data and the date do. Same commit, new verdict: something outside
  the code changed. The night has no merge to stop, so its red goes to
  a person.

### Not on a pull request

- **The quarantine job.** A red there stops nothing, and a run
  history must not mix code versions (`docs/flakiness.md`). Its
  history comes from main: each merge and each night.

### The gate on the pull request

The workflow cannot stop a merge by itself. The repository's rules
do, with a ruleset: on GitHub, **Settings**, then **Rulesets** in the
sidebar, **New ruleset**, **New branch ruleset**. Target the default
branch, turn on the rule that requires status checks to pass before
merging, and add `test` and `burn-in`. GitHub's page "Creating
rulesets for a repository" has the steps; its screens change. Without
that rule a red pull request can still be merged, and its red stops
nothing.

### The night is not on time

GitHub starts a scheduled run late when it is busy, and may drop it.
The suite's night run is set for 02:30 UTC. From 8 to 11 December
2026 it started between 13:31 and 18:29 UTC. Nothing should depend on
the hour it runs.
