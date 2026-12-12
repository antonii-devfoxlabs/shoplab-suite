// Who answers for each test file: one person, by name, as for a
// quarantined test (lesson 2.6.8). They review a change to it, a red in
// the full run goes to them, and `npm run owners -- <name>` runs their
// tests (lesson 2.7.7). The seed and setup files are left out: every run
// runs them.
export const owners: Record<string, string[]> = {
  Kofi: [
    "tests/api/cart-at-once.spec.ts",
    "tests/api/cart-files.spec.ts",
    "tests/api/cart-settings.spec.ts",
    "tests/api/cart.spec.ts",
    "tests/api/free-delivery-line.spec.ts",
    "tests/api/quote-email.spec.ts",
    "tests/ui/cart-quantity.spec.ts",
    "tests/ui/cart.spec.ts",
    "tests/ui/product-page.spec.ts",
  ],
  Lena: [
    "tests/api/access.spec.ts",
    "tests/api/delivery-names.spec.ts",
    "tests/api/order-events.spec.ts",
    "tests/api/order-rows.spec.ts",
    "tests/api/order-event-and-row.spec.ts",
    "tests/api/orders.spec.ts",
    "tests/ui/checkout.spec.ts",
    "tests/ui/healing.spec.ts",
    "tests/ui/journey.spec.ts",
  ],
  Marta: [
    "tests/api/catalogue-graphql.spec.ts",
    "tests/api/catalogue-grpc.spec.ts",
    "tests/api/catalogue-pages.spec.ts",
    "tests/api/catalogue.spec.ts",
    "tests/api/garden.spec.ts",
    "tests/api/sorting.spec.ts",
    "tests/performance/pages.spec.ts",
    "tests/ui/catalogue.spec.ts",
    "tests/ui/header.spec.ts",
    "tests/ui/home.spec.ts",
    "tests/ui/phone-width.spec.ts",
    "tests/visual/home.spec.ts",
  ],
  Omar: [
    "tests/accessibility/keyboard.spec.ts",
    "tests/accessibility/pages.spec.ts",
    "tests/api/sign-in-code.spec.ts",
    "tests/ui/account.spec.ts",
    "tests/ui/sign-up.spec.ts",
    "tests/visual/account.spec.ts",
  ],
};
