# Moving the storefront tests to Playwright

The storefront team kept four Selenium WebDriver tests of their own.
They now live in `legacy/`, beside the suite, until each one has moved
to Playwright (lesson 2.10.7). The trial in `docs/tool-choice.md`
chose Playwright for ShopLab. Two tools for one shop would mean two
of everything to keep: two sets of helpers, two reports, two
upgrades.

## The rules

- **No new test goes into `legacy/`.** A new storefront test is
  written in Playwright, from today.
- **Both suites run until `legacy/` is empty.** `npm run check` runs
  both, and the pipeline's `legacy` job runs the old one.
- **An old test is deleted only when its Playwright test has
  parity:**
  1. **Same checks.** Every check in the old test has a check in the
     new one.
  2. **Same verdicts.** The new test is green five runs in a row
     (`--repeat-each=5`) on a shop where the old one is green.
  3. **Same reds.** Break a check the same way in both tests: both
     turn red, on that check.
- **One test moves at a time**, in its own commit, with its line
  below.
- **The order.** First the tests the suite already checks, then the
  ones it checks in part, then new ones, simplest first.
- **`selenium-webdriver` leaves with the last old test**, and so do
  `legacy/` and the `legacy` job.

## The storefront tests

Ines wrote them and kept them. Kofi takes them over in Playwright.

1. **Cable Organizer's card opens its page at €9.99.** Already
   checked by `tests/ui/catalogue.spec.ts`: "opening Cable Organizer
   shows its page" checks the heading, "… shows its price" checks
   €9.99. Deleted, not moved.
2. **Three Bird Feeders cost €89.97.** Checked in part by
   `tests/ui/cart-quantity.spec.ts`: it checked the line's €89.97,
   not the cart's total. The total's check was added there. Deleted.
3. **Removing the only line empties the cart.** New in
   `tests/ui/cart.spec.ts`, with the same check and without the old
   test's one-second sleep. Deleted.
4. **The cart keeps its line after a reload.** New in
   `tests/ui/cart.spec.ts`, with Desk Mat, the product the suite
   already names, in place of Pen Holder. Deleted.

All four have moved. `legacy/`, the `legacy` job and
`selenium-webdriver` are gone.
