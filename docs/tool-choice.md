# Choosing a tool

The questions a test-tool choice depends on for this suite, where the
evidence for each comes from, what knocks a tool out, and how much each
question weighs (lesson 2.10.1). This file was written and committed
before anyone looked at a candidate's evidence, so the weights cannot be
bent toward a favourite. The trial, its scores and what it decided are at
the end (lesson 2.10.6).

## Gates

A tool that fails a gate is out before any score is added.

- **Product.** It drives the shop in Chromium, Firefox and WebKit, the
  engines of the browser matrix (lesson 2.8.7), and a test can send API
  requests beside the pages, as `api/` does.
- **Product.** It runs headless on GitHub Actions' Linux runners, with
  no account, licence key or paid plan (`docs/pipeline.md`).
- **Licence.** The licence of its package is one the owner allows: MIT,
  Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC or MPL-2.0 (the
  accessibility scan, `@axe-core/playwright`, is MPL-2.0).
- **Lifetime.** Its makers have not deprecated it, and it had a stable
  release in the last 12 months.

## Desk evidence

`npm run tool-facts -- <package> ...` reads each package from the npm
registry and checks the licence and lifetime gates: the licence of its
latest version, its stable releases in the last 12 months, and whether
its makers deprecated it. It exits with 1 when a tool is out. The
registry changes with every release, so run it again on the day you
decide. The product gates are read in each tool's documentation
(lesson 2.10.2) and tried in the trial (lesson 2.10.6).

On 13 December 2026, the tool the suite uses, `@playwright/test`, and
the one Kofi proposed, `selenium-webdriver`, both passed: Apache-2.0,
17 and 16 stable releases in the last 12 months, neither deprecated.

## Product, by architecture

How each candidate drives a browser decides what it can test at all
(lesson 2.10.2). The rows are the suite's own needs; the cells come from
each tool's documentation, read on 13 December 2026, and from a probe
that listened for the shop's answer to Add to Cart. Tools change, so
read their pages again on the day you decide.

| What the suite needs                        | Playwright                  | Selenium WebDriver                    |
| ------------------------------------------- | --------------------------- | ------------------------------------- |
| Chromium, Firefox and WebKit                | Its own builds of all three | Chrome and Firefox; WebKit as Safari  |
| WebKit on a Linux runner                    | Yes                         | No: Safari runs only on a Mac         |
| Safari as Apple ships it (lesson 2.9.9)     | No: its WebKit is patched   | Yes, one session at a time on a Mac   |
| See and change requests (`page.route`)      | Built in                    | Only in a session that asks for BiDi  |
| A fresh context for each test, side by side | Built in                    | A browser per session; BiDi adds more |
| API requests beside the pages (`api/`)      | Built in (`request`)        | Not in the tool: another library      |

Both pass the product gates, at different costs. Selenium's WebKit is
Safari, so its WebKit tests would move to a macOS runner and run one at
a time. Playwright's WebKit runs on Linux, but it is never Safari as Apple
ships it. These are facts, not scores: the trial (lesson 2.10.6)
scores Product on the suite's own tests.

## The eight questions

Weights go from 1 (matters a little) to 3 (matters a lot), as in the
decision matrix of lesson 2.2.11. A score needs evidence; the last
column says where it comes from.

| Criterion | The question for ShopLab                                             | Weight     | Evidence from                  |
| --------- | -------------------------------------------------------------------- | ---------- | ------------------------------ |
| Product   | Beyond the gates, how well does it test the shop's risks?            | 3          | Documentation, then the trial  |
| Team      | Can Lena, Kofi, Marta and Omar write and fix tests in it in a week?  | 2          | The team: what each has used   |
| Language  | Do the tests stay TypeScript, the language of the shop and services? | 2          | The documentation              |
| Ecosystem | Does it bring, or plug into, what the suite uses?                    | 1          | Documentation, then the trial  |
| Debugging | How fast does a red test show its cause, in the pipeline too?        | 3          | The trial: minutes to a cause  |
| Speed     | How long do the same ShopLab tests take on our runners?              | 2          | The trial, timed on our runner |
| Licence   | What may we do with it, and at what price?                           | Gate       | The registry, the licence text |
| Lifetime  | Will it be kept up for years, as long as the suite (decision 0001)?  | Gate and 2 | The registry, the makers' plan |

## Why these weights

- **Product and Debugging weigh 3.** The suite exists to test the
  shop's risks. And every failed run of `main` is triaged by a deadline
  (`docs/triage.md`): the minutes from a failure to its cause are spent
  on every one, for as long as the suite lives.
- **Team, Language, Speed and Lifetime weigh 2.** The four of us can
  learn a tool, but the weeks it takes are real. The shop's developers
  review tests in TypeScript. The pipeline has a time budget
  (`docs/speed.md`). The suite will outlive any one version of a tool:
  the lifetime gate throws out a tool that is already dead, and the
  weight scores how likely it is to last as long as the suite.
- **Ecosystem weighs 1.** The suite uses one add-on to the test tool,
  the accessibility scan (`@axe-core/playwright`). Load and security
  tools run beside it in Docker, whatever the test tool is.
- **Licence is only a gate.** A licence the owner allows is enough;
  among those, none is better.

## Tools below and beside the UI

The same eight questions decide a tool for API tests, for load or for a
phone app (lesson 2.10.3). Each kind asks them in its own words, and three
things move: the weights, the gates, and where the evidence comes from.
One question comes before all eight: does the suite's test tool already
do the job? Then there is no new tool to choose, only a need to add to
Product above.

### API tests

Playwright's `request` sends the suite's HTTP requests, so the JSON API
and GraphQL need no other tool. gRPC, the order events and the database
each have a client library beside it: `@grpc/grpc-js`, `amqplib`, `pg`.
A tool proposed for API tests would be weighed like this:

- **Product, 3:** every protocol the services speak (lessons 2.9.10 to
  2.9.12), not only HTTP.
- **Language, 3:** TypeScript, so the services' developers review the
  tests beside their own code.
- **Ecosystem, 2:** schemas (`zod`) and contracts (Pact) plug into it.
- **Debugging, 3:** a red test shows the request and the answer.
- **Speed, 1:** the 60 API tests took about 5 seconds against the
  services on 13 December 2026. Time is not spent here.
- **Team, 2; Licence and Lifetime:** as for the UI tool.

### Load

k6 plays the visitors, as its own program in Docker (`npm run load`,
`docs/load.md`). A load tool would be weighed like this:

- **Product, 3:** the shop's protocols, a load profile, and thresholds
  that turn the job red through the exit code.
- **Language, 2:** the language of the scripts. k6 takes JavaScript and
  TypeScript; other tools take Python, Java or a file built in a window.
- **Speed, 2:** how much load one runner makes. A starved generator
  measures its own wait as the shop's: check its CPU with `docker stats`
  during a run, and that it sent the requests the profile asks for.
- **Debugging, 2:** which step was slow (a `name` on every request).
- **Ecosystem, 1:** its summary reaches the job's log.
- **Team, 2:** as for the UI tool.
- **Lifetime, gate and 2:** read its makers' releases
  (`github.com/grafana/k6/releases`), not the npm registry. The `k6`
  package there is a placeholder from 2017, not the tool.
- **Licence:** k6 is AGPL-3.0. The suite runs it unchanged, in its own
  container: it is not in `package.json`, and the suite gives it to no
  one. The licence gate above is for packages the suite installs. A
  program run beside the suite is the owner's decision, one at a time:
  the shop's owner allowed k6 on 13 December 2026.

Page metrics stay in Playwright: the browser's own Performance APIs
measure them (`helpers/performance.ts`, lesson 2.9.6). A separate tool
is weighed only when a measure the suite needs is missing there.

### A phone app

Not asked yet. ShopLab has no app (`docs/mobile.md`), so the first
question about us, Product, has no answer, and there is nothing to
weigh. When an app comes, the questions change like this:

- **Product:** which systems, iOS or Android, and which kind of app:
  native, hybrid or React Native. Detox tests only React Native apps.
- **The runner gate:** iOS simulators need macOS, so a tool that tests
  iOS fails the Linux runner gate and needs a macOS runner.
- **Language:** XCUITest tests are written in Swift or Objective-C,
  Espresso tests in Kotlin or Java. Appium takes any language with a
  client.
- **Speed and Debugging:** the trial needs the app built and a
  simulator, an emulator or a real phone for every test that runs at
  once.
- **Lifetime:** iOS and Android change every year, and the tool's
  drivers have to follow.

## Who writes the tests

A tool makes a test in one of three ways (lesson 2.10.4). **Code:** the
test is written in a programming language and kept in this repository.
**Low-code:** it is built from the tool's ready steps, in the tool's own
editor, with code only where no step fits. **Record-and-replay:** the
tool saves what a person did on the page and plays it back. What the
team keeps and edits decides the way, not how the test began: a
recording that is exported once and then edited as code is code.

Every way gives four jobs to someone: writing the steps, choosing the
checks, fixing a test after the shop changes, and reading a red test. We
choose the way for the people who will fix the tests every week, not for
whoever writes the first one.

- **Code.** Lena, Kofi, Marta and Omar write and fix every test, in
  TypeScript, and review each other's in pull requests. So the suite's
  tool stays a code tool.
- **Recorders make drafts.** Playwright's codegen hands us code. Before
  we review a recorded test, we move its steps into page clients and
  take out the shop's address. Then we see each of its checks fail once.
- **Support tells us what to check.** The two people in support hear
  every complaint about the shop. They describe a flow in the shop's
  words, and one of us automates it.
- **Low-code is not a candidate today.** It becomes one on the day two
  things are true: people who do not write code write and fix tests
  every week, and someone is named to keep its steps. A paid tool also
  fails the second Product gate above, so the owner would change that
  gate first (lesson 2.10.5). Then the eight questions are asked again,
  Team first.

## Who keeps each tool, and how we would leave

We get a tool in one of three ways (lesson 2.10.5): open source, which
anyone may use under its licence; commercial, which we pay for; or built
by us. Each way is paid for, in money, in our hours, or in what it takes
to leave. So beyond the price, we ask four questions of every tool:

- **Support: who answers us?** Playwright's support policy
  (`SUPPORT.md` in its repository) names GitHub issues, its
  documentation and a Discord forum. Nobody promises us an answer. A paid
  plan promises what its contract says, and only that. Our own scripts
  are answered by whoever keeps them.
- **Lock-in: how much of our work is in its form?** On 13 December 2026,
  64 of the suite's 110 TypeScript files named `@playwright/test`.
  Leaving Playwright would mean rewriting most of the suite. A reporter
  is one line in `playwright.config.ts`, so leaving one costs that line.
- **The exit: what would leaving cost?** Before a tool comes in, we write
  down what we would rewrite and which data we would take out, and how.
- **Keeping it: who changes it when something around it changes?** The
  suite keeps tools of its own in 21 files, in `scripts/` and
  `helpers/healing.ts`: 2,386 lines on 13 December 2026.
  `scripts/summary.ts` changed with each new job of the pipeline.

The lifetime gate looks back twelve months, and no further. Protractor
passed it in June 2019; its makers announced its end in April 2021. Nobody
knows how long a tool will live, so we keep its exit written down instead.

### Build or buy: the run history

We keep the run history and the notice we built (`scripts/results.ts`,
`summary.ts`, `history.ts` and `notify.ts`, lesson 2.8.4). They are 663
lines, they do what `docs/triage.md` asks, and the `history` branch keeps
every run of `main` at no fee. Marta keeps them. Our exit: the history is
one plain file, `runs.jsonl` on the `history` branch, so it leaves with
us; leaving the scripts means removing four files and the steps of the
`report` job that run them. We weighed two others on 13 December 2026:

- **Allure Report** (Apache-2.0) draws a richer report from a reporter
  line. We would still store its history file ourselves, and it would not
  open our notice issue.
- **A paid dashboard** keeps the history on its servers, for as long as
  its plan says. It needs an account and a paid plan, so it fails the
  second Product gate.

We look again when keeping ours takes more than a day in a month.

### The second Product gate

"No account, licence key or paid plan" stays. The owner weighs a change
for one tool at a time, once four answers are written down: the price
over three years at our size, the support promised in writing, the exit,
and who keeps the tool.

## The trial

A proof of concept of each candidate on our own tests, for the cells the
desk could not fill (lesson 2.10.6). Everything in this part was written
and committed before the first run.

### The tests

Three tests of `tests/ui/cart.spec.ts`, one for each need in "Product, by
architecture" that could tell the two tools apart:

- "adding a product makes it say 1": wait for the page to show the
  shop's answer.
- "removing Desk Mat leaves Cable Organizer": put products in the page's
  cart through the API, then act on the page.
- "a cart answer of 500 says so": change the shop's answer to a request.

### The terms

The same for both tools: one machine, a local shop, Google Chrome
headless at 1280 × 720, one test at a time, an empty cart for each test.
Playwright's side is the suite's own tests, as they are. Selenium's side
is written the way its own documentation shows, in one day. Code we add
around a tool counts against it. Each tool's run is timed five times,
after one run that warms up the shop and the browser, on one stopwatch:
`npm run time-runs`. Speed is timed on one machine, not on GitHub's
runner: a shared runner's speed changes from run to run, and the score
needs only how the two tools compare.

### What each score means

Each criterion scores 1, 2 or 3, and a score is multiplied by the
criterion's weight. Licence is a gate and scores nothing.

- **Product.** 3: every trial test, in the tool's own API. 2: every
  trial test, with code of ours around the tool. 1: a trial test it
  cannot do.
- **Team.** 3: the four of us write and fix tests in it today. 2: one of
  us does, and teaches the others in a week. 1: weeks for all of us.
- **Language.** 3: TypeScript, with types from the tool's makers. 2:
  TypeScript, with types we take from others or write ourselves. 1: not
  TypeScript.
- **Ecosystem.** Three things the suite uses beside its tests: the
  accessibility scan (its one add-on), screenshot comparison, and a
  results file the pipeline reads. 3: the tool brings or plugs into all
  three. 2: two of them. 1: one or none.
- **Debugging.** Four questions about a failed test: which check
  failed, what it expected, what the page showed, what the page looked
  like. 3: the first red answers all four, with what the tool brings.
  2: all four, with code of ours. 1: we must run it again to know.
- **Speed.** The median of the trial's runs. 3: within 1.25 times the
  faster tool's. 2: within 2 times. 1: slower.
- **Lifetime.** 3: kept by several makers, or by a standard, for years.
  2: kept by one company, with steady releases. 1: one keeper, and fewer
  releases each year.

### What the trial found

On 13 December 2026, on a MacBook Pro with an Apple M2 Pro (12 cores,
16 GB, macOS 26), against ShopLab build 1.0 on the same machine, with
Google Chrome 158, `@playwright/test` 1.65.1 and `selenium-webdriver`
4.55.0. The Selenium side is in `trial/selenium/` on the branch
`selenium-trial`. Scores are Playwright's first, then Selenium's.

- **Product: 3 and 2.** Both tools did all three tests. Selenium needed
  code of ours around it: Node's `fetch` and the cart's cookie handed to
  the browser for the API, and 15 lines of BiDi's network module for the
  500, where Playwright's `page.route` takes 3.
- **Team: 3 and 1.** As the team said at the desk (lesson 2.10.1).
- **Language: 3 and 2.** `@types/selenium-webdriver` 4.35.7 has no types
  for the three BiDi modules the 500 test imports, so we wrote
  `trial/selenium/bidi.d.ts`, 33 lines.
- **Ecosystem: 3 and 1.** Selenium plugs into the accessibility scan
  (`@axe-core/webdriverjs`, MPL-2.0). It has no screenshot comparison.
  Node's test runner writes JUnit XML, but `scripts/results.ts` reads
  Playwright's JSON, so only code of ours would make the pipeline read
  it, and this meaning has no step for code of ours.
- **Debugging: 3 and 2.** Playwright's red named the line, the expected
  and the received text, and kept a screenshot and a trace. Selenium's
  said "Waiting until element text is", with no text after it, and named
  no line of ours. Our `waitForText` and `keepScreenshot` made it answer
  all four questions.
- **Speed: 3 and 2.** Medians of 2.1 to 2.2 s and 3.4 to 3.6 s, in four
  sets of five runs: Selenium took about 1.6 times as long. Most of the
  gap is a browser started and closed for each test, about half a second
  each time.
- **Lifetime: 2 and 3.** Playwright is kept by one company's team.
  Selenium is kept by volunteers and sponsors, and its WebDriver is a W3C
  standard that every browser maker builds a driver for.

Each score times its weight, out of 45: Playwright 43, Selenium
WebDriver 29.

### What the trial decided

The suite stays on Playwright. Selenium won one row, Lifetime. It lost
both rows that weigh 3, Product and Debugging. It also lost Team. We run
the trial again if the suite needs what Playwright cannot do, such as
Safari as Apple ships it, or if its makers stop releasing it.
