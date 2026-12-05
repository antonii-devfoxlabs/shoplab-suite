# How this suite finds elements

The locator strategy of this suite, and the test-id contract it
keeps with ShopLab's developers. Every new locator follows it.

## The order of preference

Start at the top. Step down a rung only when the rung above cannot
find exactly one element by a fact that stays the same while users
see no change.

| Rung | Locator                                   | Use it for                                     |
| ---- | ----------------------------------------- | ---------------------------------------------- |
| 1    | `getByRole`, with a name where it has one | Every control a user acts on, every heading    |
| 2    | `getByLabel`, `getByText`, `getByAltText` | A field by its label, words, a picture         |
| 3    | `getByTestId`                             | A value the test checks, such as a price       |
| 4    | CSS or XPath                              | Nothing above works: short, on a stable fact   |

Never a generated class name (`.slcJ-G_button`), a full path
(`/html/body/…`), or `.first()` to pick one of many.

## The test-id contract

What the suite expects of every `data-testid` in ShopLab:

1. **Named by a pattern**: the page, the part, the thing, in lower
   case, joined by hyphens: `cart-promo-apply`. An element that
   repeats adds its record's id: `cart-line-10-quantity`.
2. **Unique**: one element on the page carries it.
3. **Stable**: a person writes it. No build tool makes it, and new
   words or new styles do not change it.
4. **Changed with the tests**: a rename or a removal is announced to
   the testers and lands together with the tests that use it.
5. **In every build the tests run against**, production included.
