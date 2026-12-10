# How this suite finds elements and acts on them

The locator strategy of this suite, how it acts on elements, and the
test-id contract it keeps with ShopLab's developers. Every new locator
and action follows it.

## The order of preference

Start at the top. Step down a rung only for a reason: the rung above
cannot find exactly one element by a fact that stays the same while
users see no change.

1. **`getByRole`**, with a name where it has one: every control a
   user acts on, every heading. For a field, `getByLabel` is the
   same search, by the field's name.
2. **`getByLabel`, `getByText`, `getByAltText`**: an element with no
   role, by its label, its words or its picture. `getByPlaceholder`
   only for a field with no label, `getByTitle` last.
3. **`getByTestId`**: a value the test checks, such as a price.
4. **CSS or XPath**: nothing above works. Keep it short, on a fact a
   person wrote.

Never a generated class name (`.slcJ-G_button`) or a full path
(`/html/body/…`).

## One of many

When a search finds many elements that look alike, such as cards or
the rows of a table, reach the one you mean by what it holds:

1. **`filter`** the list by its text (`hasText`) or by an element
   inside it (`has`).
2. **Chain** the next search onto it, so it looks only inside.
3. **Position** (`first`, `last`, `nth`) only when the order is
   what the test checks.

## Boundaries

A locator searches one page or frame, and the open shadow roots
inside it.

1. **Shadow DOM**: every locator but XPath reaches into an open
   shadow root. A closed one hides its elements from every locator:
   ask the developers to make it open in every build the tests run
   against.
2. **Frames**: find the `<iframe>` by the strategy, then search
   inside it with `contentFrame()`. A frame inside a frame takes
   one `contentFrame()` for each frame.

## Dynamic pages

Some facts are made by the page, new on each run or while the test
runs. Never rest a locator on one of them.

1. **Generated ids**: an id made from data or by the framework, such
   as `quantity-525`, is new on the next run. Find the element by
   the order of preference, never by that id.
2. **Virtualised lists**: a list that draws only the rows in its
   window has no other rows on the page. Bring a row into the window
   as a user does, by searching or scrolling, before you look for
   it. Never count the rows to count the list.
3. **Translated text**: the words change with the language. Every
   test runs in one language, set in `playwright.config.ts`:
   American English, `en-US`. A test of another language sets its
   own.

## Acting on elements

Every action goes through the page the way a user's does.

1. **The user's own action**: `click`, `fill`, `press`,
   `selectOption`, `check`, `hover`, `dragTo`. Playwright first checks
   that a user could act, then uses a real mouse or keyboard.
2. **Never `force: true`**: it skips the checks, but the press still
   lands on whatever is on top. The test fails later, far from the
   cause.
3. **Never a scripted action**: no `dispatchEvent`, no `click()` run
   inside `evaluate`. It reaches an element no user can reach, so the
   test can pass while users are stuck.
4. **Blocked?** First do what a user must do: accept the banner, open
   the menu. If no user can get past it either, the red run is right:
   report it.

## The test-id contract

What the suite expects of every `data-testid` in ShopLab:

1. **Named by a pattern**: the page, the part where the page has
   more than one, the thing, in lower case, joined by hyphens:
   `cart-promo-apply`, `product-price`. An element that repeats adds
   its record's id: `cart-line-10-quantity`.
2. **Unique**: one element on the page carries it.
3. **Stable**: a person writes it. No build tool makes it, and new
   words or new styles do not change it.
4. **Changed with the tests**: a rename or a removal is announced to
   the testers and arrives in the same change as the tests.
5. **In every build the tests run against**, including production.

The contract asks for a test id only where the third rung needs one,
not on every element. When the suite needs one that does not exist,
it asks the developers instead of writing a CSS selector around it.
The test-id contract is one part of a wider one: `docs/testability.md`
lists every way in the suite asks the developers for.

## When a locator breaks: healing by rule

A new build can cut the fact a locator reads: new words, a renamed
test id, a div around a button. Healing finds the element again by
another fact. The suite has two healers, in `helpers/healing.ts`
(lesson 2.5.9). Both follow rules, so the same page always gives the
same answer.

1. **A fallback** (`firstThatFinds`): several locators for one
   element, in the order of preference above. The first that finds
   exactly one element wins. It waits until the page shows any of
   them first, because `count()` does not wait.
2. **Matching by facts** (`fingerprintOf`, then `bestMatch`): on a
   green run, remember five facts of the element: its tag, its
   `type`, its words, its test id and its place (the tags of its
   parents). When the locator finds nothing, score every element on
   the page by the facts it kept. The best one wins only if it kept
   more than half, three of five, and no other element kept as many.
   It is then found by its own test id.

A tool that sits between the tests and the browser and heals every
search, with no change to the tests, is a healing proxy. This suite
has none.

### A heal is a proposed change

A healer sees only that a locator found nothing. It cannot tell why
(lesson 2.5.10):

1. **A harmless change**, such as new words on a button. The heal is
   right, and the page client needs the new locator.
2. **A broken promise**, such as a button with no words. The heal
   finds the right element and hides a defect that users meet.
3. **The element is gone**, and another one looks like it. The heal
   finds the wrong element, and the test checks that one instead.

A locator is also a check: it says that an element with these facts
is on the page. So no heal is silent. Every heal sends a proposal: the
locator the test was written with, the one that found an element
instead, and that element as the accessibility tree shows it. By
default the test fails softly (`failSoftly`): it goes on with the
healed element, so its later checks still run, and its verdict is red
with the proposal as the message.

A person reads each proposal and does one of two things:

1. **Accept it**: change the page client, by the order of preference
   above. A new name on a button is a new name in `getByRole`, not a
   step down to the test id.
2. **Report a defect**: the element lost a fact users rely on, or the
   healed element is not the one the test meant.

Never accept a proposal without reading it, and never turn the red
into a note on a green run: nobody opens the report of a green run.

No test of the shop heals today. Every locator follows the order of
preference, and a cut is fixed in its page client. A test may heal
only where a harmless change has cut the same locator more than once,
and only through the healers in `helpers/healing.ts`. The test calls
the healer itself: a page client hands out locators and checks nothing
(`docs/layers.md`).
