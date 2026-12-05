# How this suite finds elements

The locator strategy of this suite, and the test-id contract it
keeps with ShopLab's developers. Every new locator follows it.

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
