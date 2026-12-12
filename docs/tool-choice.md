# Choosing a tool

The questions a test-tool choice depends on for this suite, where the
evidence for each comes from, what knocks a tool out, and how much each
question weighs (lesson 2.10.1). This file was written and committed
before anyone looked at a candidate's evidence, so the weights cannot be
bent toward a favourite. The trial, its scores (lesson 2.10.6) and the
decision record come later.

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
