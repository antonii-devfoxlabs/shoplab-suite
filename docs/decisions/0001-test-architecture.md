# 1. The suite's architecture

- Status: accepted, 8 December 2026 (lesson 2.2.11)
- Tried on: `keywords-prototype`, `screenplay-prototype`,
  `bdd-prototype`

## Context

- **Team.** Everyone who writes or changes a test writes TypeScript.
  The product owner agrees each story's examples with the team before
  it is built; nobody else reads the test code.
- **Product.** Almost every test has one customer: 1 of the 47 tests
  has two. Next month the services team starts adding tests of
  journeys through both the API and the pages.
- **Lifetime.** The suite lives as long as ShopLab does: years, with
  new teammates every year and new pages every month.

## Decision

The tests stay TypeScript, on page clients, API clients and fixtures
built from parts: a hybrid of modular and data-driven
(`docs/layers.md`). A journey that many tests repeat becomes one
function over those clients (a domain action, Module 3), in the domain
layer; no new layer sits between the tests and the clients.

The weighted scores, out of 39: page clients 37, Screenplay 27,
keywords 25, Gherkin 21. The lead is 10 points; the heaviest weight
is 3, so the lead is clear.

## Alternatives rejected

- **Screenplay.** The checkout test reads well as tasks (14 lines,
  against 16 with page clients). But it stands on about 140 lines of
  layer and fixture and five new terms, and it needed two new
  questions for its two checks. It is the best at journeys through the
  pages and the API, and it pays when many tests have two or more
  people.
- **Gherkin.** A second file for each test's words, steps whose words
  must match, a generate step and a package. It pays when people who
  do not write code write or review the scenarios.
- **Keywords (keyword-driven).** A table runner and a keyword library
  between the tests and the clients; a misspelled keyword passes every
  check until the test runs. It pays when many people who do not code
  write tests.
- **Linear.** Every step written out in each test: fine for a few
  tests that live a few months, not for a suite that lives for years.

## Consequences

- A new page needs one page client and its fixture; nothing else.
- New teammates learn one way to write a test.
- Journeys through the pages and the API get domain actions in
  Module 3; until then, the helpers in `helpers/` hold them.
- The three prototypes stay on their branches, unmerged.

## Look again when

- many tests need two or more people at once;
- people who do not write code write or review the tests;
- the journeys through the pages and the API stay long and repeated
  even with domain actions.
