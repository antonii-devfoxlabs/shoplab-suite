# The review checklist

Every change to this suite is read against this list: your own change
before you ask anyone to review it, and a teammate's before you approve
it. Go in order. The first questions cost the least. If the first one
gets a no, stop and send the change back. After that, write down every
no you find, so the author can fix them all at once.

## 1. Does it run?

- [ ] `npm run check` passes: types, lint rules, layout, and every test,
      with no `test.only` left.
- [ ] The new test is in the run: the count of tests went up by one, and
      its title is in the output.

## 2. Can it fail?

- [ ] You saw it red: skip its action, or change the value it expects,
      and it fails. Then undo it, and it passes.
- [ ] The failure says what went wrong: what was expected, and what the
      page showed.

## 3. Does it check what its title says?

- [ ] The title names an action and its result.
- [ ] An assertion checks that result, as a shopper would see it, with
      `await expect(…)` on a locator, which retries.
- [ ] Each check reads a promise of the requirements or the API
      documentation, and nothing that is only true today: not how many
      products the catalogue holds, not which one comes first
      (`docs/determinism.md`, "Brittle checks").

## 4. Will it pass tomorrow?

- [ ] Every locator follows `docs/locator-strategy.md`: a role, a label,
      the words a user sees, or a test id, found inside its part. No place
      in a list, such as `first()`, and no generated class name.
- [ ] It waits for a condition, never for a fixed time.
- [ ] It makes its own data and starts from a clean account: it needs
      no other test to run first, and cleans what it needs before it
      starts, never only after it ends (`docs/decisions/0002-test-data.md`).
- [ ] It changes nothing shared: no shop setting, no feature flag. A
      setting it relies on, it sets on something it owns, such as its
      own cart (`docs/determinism.md`, "Shared things").
- [ ] Any date or time it checks is one it chose, in a stubbed answer or
      on a clock it set; it never works out "today" from its own clock.
- [ ] It waits for a sign that the work it needs is done: the work's own
      status, or the change where the reader sees it, for as long as the
      shop promises. Never a fixed time (`docs/determinism.md`,
      "Readiness signals").
- [ ] Every random value it uses comes from the `random` fixture, and it
      checks a list's order only where the shop promises one
      (`docs/determinism.md`, "Randomness").
- [ ] Nothing it checks depends on the machine: money and dates through
      a helper that names its locale, what the page shows rather than
      where, and no time limit of its own (`docs/determinism.md`,
      "Drift").
- [ ] It finds an element again only through the suite's healers, which
      report every heal as a proposed change: no `try`/`catch` around a
      locator, no heal that ends green (`docs/locator-strategy.md`, "A
      heal is a proposed change").
- [ ] It reaches each state it checks through the shop or a way in the
      developers built for tests. A state it cannot reach gets a request
      in `docs/testability.md`, not a detour (lesson 2.5.8).
- [ ] It checks one behaviour, and makes what it needs before that
      through the API: it walks through no page it does not check. A
      journey checks only what one page hands on to the next
      (`docs/determinism.md`, "Test size").

## 5. Does it fit the suite?

- [ ] It is in the right folder and file, named and tagged as the README
      says.
- [ ] It uses the page objects, components, helpers and fixtures the
      suite has. New shared code goes to its home.
- [ ] The diff holds only what the change is for (`git diff --stat`), and
      the commit is worded like the ones before it.

## A review comment

- **Where**: the file and the line.
- **What happens**: what the line does, and what that costs.
- **A way out**: the change you suggest.
- **How much it matters**: _must_ (the change waits for it) or _nit_ (a
  matter of taste: the author decides).
