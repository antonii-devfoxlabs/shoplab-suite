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
  night, the person on triage duty looks (`docs/triage.md`). A red that
  sets nothing off is only a report.
- **What a green run proves**: only what ran, against what it ran,
  at that moment. Nothing more.
- **Where a check goes**: the earliest stage whose time budget it fits
  and whose environment can run it. A later stage runs what an
  earlier one cannot afford or cannot see.

| Stage        | Starts on                                         | Runs                                                                                                             | Against                                                         | Its red                                        | A green run proves                                        |
| ------------ | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------- |
| Pull request | Every push to a pull request                      | `test`, `services`, `visual`, `load`, `security`, then `burn-in`, `report`; `browsers` with the label `browsers` | The services, started in the job; the deployed shop, as a guest | Stops the merge, once the checks are required  | The change works with main as it was when the run started |
| Merge        | A push to `main` (`my-suite` in a learner's copy) | `test`, `services`, `visual`, `load`, `security`, `quarantine`, then `report`                                    | The services, started in the job; the deployed shop, as a guest | Holds new work until main is green again       | Main works, with every change merged so far               |
| Night        | 02:30 UTC, often hours late                       | `test`, `visual`, `security`, `quarantine`, then `browsers`, `report`                                            | The deployed shop, as a guest                                   | The person on triage duty looks; nothing waits | Main still works with the shop as it is that day          |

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
merging, and add `test`, `services`, `visual`, `load`, `security` and `burn-in`,
and `legacy` while the storefront tests move (`docs/migration.md`). GitHub's page "Creating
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

- **The `load` job** starts the same services the same way and runs
  the load test against them with k6 (2.9.5, `docs/load.md`). A load
  test runs only against a shop the run owns, never the deployed one.
- **The `security` job** needs no shop. It checks the suite's packages
  with `npm audit` and every commit with gitleaks (2.9.7,
  `docs/security.md`). It runs at night too: the code does not change
  at night, but the list of known advisories does.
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

## The report

Each job keeps its own HTML report, as an artifact, for 30 days. Nobody
opens it until a run is red, and it holds one run. People need three
more things, and the `report` job gives them, after every other job:

| Who reads it               | What            | Where                                         | Answers                                    |
| -------------------------- | --------------- | --------------------------------------------- | ------------------------------------------ |
| Whoever opens the run      | The **summary** | The run's Summary page, every stage           | What failed in this run, why, which report |
| Anyone, later              | The **history** | The branch `history`: `runs.jsonl`, README.md | Is it new? Has it been red before? Trends  |
| Everyone watching the repo | The **notice**  | An issue, "main is red", opened and closed    | Main changed colour: look now              |

- **The summary** is the job summary GitHub shows on the run's page
  (`$GITHUB_STEP_SUMMARY`): each test job's counts, each test that
  was not green with its first error line, and the artifact that holds
  its report. `npm run summary -- . test=failure` prints it for a run
  on your computer.
- **The history** keeps one line for every run of main: the merge and
  the night, never a pull request (a pull request's red is about a
  change that is not in main). Artifacts and logs are deleted after a
  while; the branch keeps every run. Its README.md is the page people
  read: the last 30 runs, and the tests that were not green in them.
  It crosses commits on purpose, to show when something changed. A
  flake rate needs runs of one commit (`docs/flakiness.md`); this is
  not one.
- **The notice** is sent only when main changes colour: it opens when
  main turns red, gets a comment when other tests turn red, and closes
  when main is green again. Every other run sends nothing. A message
  for every run is a message nobody reads.
  `npm run notify -- --replay upstream/history` prints what a history
  would have sent: for the 120 runs of main from 7 to 11 December 2026,
  8 messages.
- **Who acts on a notice, and by when**, is `docs/triage.md` (2.8.5):
  the notice names the person on triage duty, the time the red is due,
  and the owner of each test. The notice makes sure that someone hears;
  triage makes sure that one person acts.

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

## Secrets and access

Every credential the pipeline holds, what it opens, and where its
value can end up (2.8.6). For each one, ask three questions: what can
it do, where can its value end up, and whose code runs beside it?

| Credential                                | What it opens                                                         | Which jobs get it                               | Where its value can end up                                                                         |
| ----------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `GITHUB_TOKEN`                            | This repository, during one job; the job's `permissions:` say how far | Every job gets its own                          | Every step and action of its job can use it; it ends when the job ends                             |
| `SHOPLAB_ACCOUNT_POOL_PASSWORD`, a secret | The pool's test accounts on the shop, and nothing else                | `test`, `burn-in`, `quarantine`, and the shards | The log shows `***`; a failed test's trace holds it in clear text, so the `playwright-report` does |

- **The least, written in the file.** The top of each workflow gives
  every job's token read access to the code and the image. A job that
  needs more asks for it in its own `permissions:`. Only the report
  job writes: it pushes the branch `history` and opens and closes the
  notice. The file says it, so a change to the repository's settings
  cannot give a job more.
- **No package beside a token that can write.** `npm ci` runs code
  from every package it installs, and every step of a job can use the
  job's token. So the report job runs only the suite's own scripts,
  which need no package. `npm run permissions` checks all three rules
  of this section on every run.
- **The log masks a secret; nothing else does.** GitHub blanks out a
  secret's exact value in the log. A value made from it, such as the
  same text in hex, is shown unless the step masks it first with
  `::add-mask::`. A file a job uploads is not masked at all: a report
  is as public as the repository. In a public copy, anyone signed in to
  GitHub can download a run's `playwright-report` and read the pool's
  password in a failed test's trace.
- **So the pool's password opens only the pool.** It is invented for
  the pool, used nowhere else, and opens only test accounts with no
  real person's data. If it leaks, start a new pool: a new
  `SHOPLAB_ACCOUNT_POOL` and a new password, then
  `npm run seed-accounts`. A real person's password, or a token that
  can change a real system, never goes into a test run.
- **A pull request from a fork is untrusted code.** It runs on
  `pull_request`, with a token that only reads and with no secrets: the
  tests that need a customer skip, and the merge runs them. A first-time
  contributor's run waits until someone with write access approves it.
  No workflow here runs on `pull_request_target`, which would give that
  code the secrets and the repository's own token.

## The browser matrix

ShopLab promises the current Chrome, Edge, Firefox and Safari, and
every page on a phone screen 375 px wide (SL-9). The suite's projects
cover them. Chrome and Edge are both built on Chromium, so one project
covers both:

| Project    | Engine   | Screen                                  | Tests           | When                                      |
| ---------- | -------- | --------------------------------------- | --------------- | ----------------------------------------- |
| `chromium` | Chromium | Desktop, 1280 × 720                     | All: API and UI | Every stage                               |
| `firefox`  | Gecko    | Desktop, 1280 × 720                     | UI              | Night; a pull request labelled `browsers` |
| `webkit`   | WebKit   | Desktop, 1280 × 720                     | UI              | Night; a pull request labelled `browsers` |
| `phone`    | WebKit   | An emulated iPhone SE: 375 × 667, touch | UI              | Night; a pull request labelled `browsers` |

- **A test goes into the matrix when its verdict can change with the
  browser.** The UI tests drive a browser and check what it shows. The
  API tests send requests from Node.js and drive no browser, so they
  run once, in `chromium`.
- **An emulated phone is not a phone.** `phone` is WebKit on a Linux or
  Mac machine with a phone's screen size, pixel density, touch events
  and user agent. It finds what a narrow screen and touch change. It
  does not find what only a real iPhone, its Safari or its keyboard
  does.
- **How often follows what changes.** The browsers change only when
  Playwright is upgraded (they are pinned with it, "The tools every run
  gets"). That pull request gets the label `browsers`, and the matrix
  runs on it. The deployed shop changes any day, so the matrix runs
  every night. Every other pull request and merge runs Chromium alone:
  a red that only one engine shows is rare, and a day's wait for it is
  cheap.
- **One machine, after the test job.** The job `browsers` runs the
  three projects in one Playwright run, in the image with every browser
  (`shoplab-suite-ci-browsers`, built from the same `ci/Dockerfile`).
  It waits for the job `test`, because both sign in to the pool's
  accounts, and two machines must never share one.
- **On your computer**, install the two browsers once with
  `npx playwright install firefox webkit` (on Linux with
  `--with-deps`). Then `SHOPLAB_BROWSERS=all` adds the three projects
  to a run: `SHOPLAB_BROWSERS=all npx playwright test --project=webkit`.

## Remote browsers

A **remote browser** runs on another machine than the tests. The
tests send it every command over one connection, a WebSocket, and it
sends every answer back. A **grid** is a service of many remote
browsers that hands each test run one of them: Selenium Grid in a
company's own network, or a cloud that rents browsers. Playwright
reaches a Selenium Grid only experimentally, for Chrome and Edge,
through another setting (`SELENIUM_REMOTE_URL`), not through
`SHOPLAB_BROWSER_SERVER`.

- **The suite uses its own browsers.** Every engine SL-9 needs runs on
  GitHub's Linux machines, in the suite's image (`docs/pipeline.md`,
  "The browser matrix"). A grid would add the costs below and buy
  nothing.
- **When a grid pays.** When a browser cannot run on the pipeline's
  own Linux machines: WebKit on macOS, the nearest Playwright gets to
  Safari (it cannot drive branded Safari at all), or an old browser
  version. When the shop is reachable only from inside a company's
  network. When a run needs more browsers at once than its machines
  hold. GitHub also rents macOS and Windows runners, at a higher price
  per minute (checked 12 December 2026; prices may change): another
  way to WebKit on macOS, without a grid.
- **A real phone is not a grid's browser.** Safari on a real iPhone
  needs other tools than Playwright, such as Appium with a device
  cloud or a phone of your own (lesson 2.9.6).
- **Try it on your computer.** `npm run browser-server` starts
  Playwright's own browser server in Docker, on port 3000, with the
  same Playwright version as the tests (the tests refuse any other).
  Then `SHOPLAB_BROWSER_SERVER=ws://127.0.0.1:3000/` makes every worker
  connect to it instead of starting a browser.
- **`localhost` is the browser's own machine.** A browser in a
  container or a cloud cannot open `http://localhost:3561` on yours.
  The config's `exposeNetwork: "<loopback>"` sends those requests back
  through the connection. A shop on the web needs nothing.

### What it cost, measured

The 44 UI tests with their seed and setup, in `chromium`, 6 workers,
against ShopLab 1.0 on the same computer (MacBook Pro, Apple M2 Pro,
12 cores, 16 GB, macOS 26.5.2; Docker with 12 CPUs and 4 GB), 12
December 2026. A small proxy held every message for 10 or 25 ms in each
direction, to put the browser that far away:

| Where the browser ran       | Wall time, 3 runs | Red runs |
| --------------------------- | ----------------- | -------- |
| On the computer, as usual   | 8.1–9.2 s         | 0 of 13  |
| In Docker, on the computer  | 8.8–9.0 s         | 0 of 3   |
| 20 ms away (there and back) | 12.8–14.8 s       | 1 of 3   |
| 50 ms away (there and back) | 19.6–19.9 s       | 3 of 13  |

- **Distance multiplies.** Every command waits for its answer, and a
  test sends many, so each millisecond of distance is paid many times
  in every test. 50 ms more than doubled the run.
- **Each red was a different test**, waiting for a page or an element
  that did not come in time. The same tests on the computer were green
  in every run. Distance is one more hidden input (lesson 2.5.1): a
  test that has room on a near browser can run out of time on a far
  one.
- **A server that is down turns the whole run red** in seconds: 44
  failed with `connect ECONNREFUSED` before any page opened. Triage it
  as an environment red (`docs/triage.md`), not as 44 broken tests.
- **A version apart refuses to connect**: `428 Precondition Required`
  and "Playwright version mismatch". Upgrade the tests and the server
  in the same pull request (`docs/pipeline.md`, "The tools every run
  gets").
