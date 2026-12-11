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

| Stage        | Starts on                                         | Runs                               | Against                                                         | Its red                                       | A green run proves                                        |
| ------------ | ------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------- |
| Pull request | Every push to a pull request                      | `test`, `services`, then `burn-in` | The services, started in the job; the deployed shop, as a guest | Stops the merge, once the checks are required | The change works with main as it was when the run started |
| Merge        | A push to `main` (`my-suite` in a learner's copy) | `test`, `services`, `quarantine`   | The services, started in the job; the deployed shop, as a guest | Holds new work until main is green again      | Main works, with every change merged so far               |
| Night        | 02:30 UTC, often hours late                       | `test`, `quarantine`               | The deployed shop, as a guest                                   | Sends a person to look; no change waits on it | Main still works with the shop as it is that day          |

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
merging, and add `test`, `services` and `burn-in`. GitHub's page "Creating
rulesets for a repository" has the steps; its screens change. Without
that rule a red pull request can still be merged, and its red stops
nothing.

### The night is not on time

GitHub starts a scheduled run late when it is busy, and may drop it.
The suite's night run is set for 02:30 UTC. From 8 to 11 December
2026 it started between 13:31 and 18:29 UTC. Nothing should depend on
the hour it runs.

## The environments

An **environment** is the shop a stage's tests talk to. A green run
proves only what that environment holds.

| Environment                   | Whose shop                           | Its data                          | Lives                          | A green proves                                                         | It cannot prove                                     |
| ----------------------------- | ------------------------------------ | --------------------------------- | ------------------------------ | ---------------------------------------------------------------------- | --------------------------------------------------- |
| Local: your computer          | The services you started, any commit | Whatever earlier runs left        | Until you stop it              | The tests pass on your machine, against your copy                      | Anything about another machine or the deployed shop |
| Ephemeral: the `services` job | The services at one pinned commit    | Fresh in every run, nobody else's | One job; gone with the machine | The tests pass against that commit, with clean data and its test doors | Pages, real email, the deployed setup               |
| Staging: the deployed shop    | Build 1.0, as deployed               | Shared with every other learner   | Always                         | The tests pass against the shop as it is deployed, at that moment      | Which change of the shop or its data made a red     |

- **The `services` job** checks out `shoplab-services` at one commit,
  starts it with `docker compose up --build --wait`, and runs
  `tests/api` against it in the suite's image. The machine is thrown
  away when the job ends, and the shop with it.
- **Pin the environment as you pin the tools.** The job names the
  services by a commit, not by a branch or a tag. A newer services
  commit reaches the suite in a pull request of its own, as a tool
  upgrade does.
- **The tests that need the services** (the test door, the inbox, the
  shop's settings, the shopping list) skip against the deployed shop.
  Before 2.8.3 no pipeline run ran them.
- **Not at night.** The pinned shop does not change at night, so a
  night run there would repeat the merge's answer. The night keeps
  the deployed shop, the one environment that can change.
- **The deployed shop plays staging.** ShopLab has no staging of its
  own that the suite can reach. Build 1.0 is deployed, long-lived and
  shared, which is what a staging environment is.

## The tools every run gets

A run is reproducible when the same commit gets the same tools, in
every run, on every machine. Each tool is pinned by one thing:

| Tool                              | Pinned by                                     | Before 2.8.2                           |
| --------------------------------- | --------------------------------------------- | -------------------------------------- |
| The packages, Playwright included | `package-lock.json`, installed with `npm ci`  | Pinned                                 |
| Chromium                          | The Playwright version in `package-lock.json` | Pinned                                 |
| Chromium's system libraries       | The image (`ci/Dockerfile`)                   | Whatever Ubuntu's servers had that day |
| Node.js                           | The image's `FROM` line, to the patch version | Any 24, the newest the runner had      |
| The operating system              | The image's `FROM` line, by digest            | Whatever GitHub's `ubuntu-latest` was  |
| The image itself                  | Its digest in `tests.yml`                     | (no image)                             |

- **Build** the image in a pull request that changes `ci/Dockerfile`
  or `package-lock.json`: `image.yml` builds it and publishes it to
  the repository's packages. The push's last line holds the digest.
- **Pin** it in the same pull request: the digest goes into every
  job's `container:` in `tests.yml`. The tests run on the new image
  before it reaches main.
- **Upgrade on purpose.** A pin does not stop change; it lets you pick
  its day. Upgrade Node.js, Playwright or Debian in a pull request of
  its own, read the tool's release notes first, and change nothing
  else in it. A pinned image gets no security fixes by itself, so
  upgrade at least once a month.
