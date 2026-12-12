# Accessibility checks

A page is accessible when everyone can use it: with a screen reader,
with the keyboard alone, with weaker eyesight. The suite checks part of
that by machine (lesson 2.9.3), and names the rest for a person (lesson
2.9.4).

## What runs, and where

| File                                   | What it checks                                                   |
| -------------------------------------- | ---------------------------------------------------------------- |
| `tests/accessibility/pages.spec.ts`    | A scan of four pages against the rules of WCAG 2.2, levels A, AA |
| `tests/accessibility/keyboard.spec.ts` | The sign-in form with the keyboard alone: Tab order, Enter       |

- The tests run in the project `accessibility`, in Chromium, as a
  guest. They run with the rest: in `npm run check` and in the
  pipeline.
- The scan is axe (`@axe-core/playwright`), with the rules tagged for
  WCAG 2.0, 2.1 and 2.2 at levels A and AA. `helpers/accessibility.ts`
  turns its result into one line per element, `<rule>: <element>`, and
  attaches axe's own words to the report.
- A scan reads the page as it is when it runs. Each test waits for its
  page first. A state the page reaches later, such as an error message,
  needs its own scan after the step that shows it.

## Known findings

A finding the shop has not fixed yet is reported, then allowed in its
test, by its rule and its element. Never turn a rule off: that hides it
on every page, for every element.

| Page | Finding               | What is wrong                                                | Reported         |
| ---- | --------------------- | ------------------------------------------------------------ | ---------------- |
| Cart | `definition-list: dl` | The summary's note is a `<p>` inside the `<dl>` of its terms | 12 December 2026 |

When the shop fixes one, its test goes red: delete the row and the
line in the test.

## What the scan does not check

A clean scan means no rule found a fault. It does not mean the page is
accessible. axe also returns `incomplete`: elements it could not decide,
such as text over a picture. The helper does not fail on them. Measured
on the sign-in page (lesson 2.9.4):

| Change to the page                  | Scan   | Keyboard test | A person |
| ----------------------------------- | ------ | ------------- | -------- |
| No focus outline on any element     | Passes | Passes        | Sees it  |
| Sign In first in the Tab order      | Passes | Fails         | Sees it  |
| The Email field labelled "Password" | Passes | Fails         | Sees it  |

What a person checks on every page that changes:

1. Go through the page with Tab, and back with Shift + Tab. The outline
   always shows where you are, and the order follows the page.
2. Every label, button and link says what it does, in the shop's
   words.
3. Read the page with a screen reader: VoiceOver on macOS, Narrator on
   Windows, Orca on Linux. Every message reaches you, errors included.
