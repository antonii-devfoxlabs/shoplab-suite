import { test as base } from "@playwright/test";
import { CataloguePage } from "../pages/catalogue-page.ts";
import { CheckoutPage } from "../pages/checkout-page.ts";
import { OrderPage } from "../pages/order-page.ts";
import { ProductPage } from "../pages/product-page.ts";
import { SignUpPage } from "../pages/sign-up-page.ts";
import { SiteHeader } from "../components/site-header.ts";

// One file of the shop's fixtures: a client for each page, made on
// the test's own page
type PageFixtures = {
  catalogue: CataloguePage;
  productPage: ProductPage;
  checkoutPage: CheckoutPage;
  orderPage: OrderPage;
  signUpPage: SignUpPage;
  header: SiteHeader;
};

export const test = base.extend<PageFixtures>({
  // The catalogue page, already open
  catalogue: async ({ page }, use) => {
    const catalogue = new CataloguePage(page);
    await catalogue.goto();
    await use(catalogue);
  },

  // The product page, not yet open: the test says which product
  productPage: async ({ page }, use) => {
    await use(new ProductPage(page));
  },

  // The checkout page, not yet open: the test fills the cart first
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },

  // The page of an order, not yet open: Place Order or the test opens it
  orderPage: async ({ page }, use) => {
    await use(new OrderPage(page));
  },

  // The sign-up page, not yet open
  signUpPage: async ({ page }, use) => {
    await use(new SignUpPage(page));
  },

  // The header of whatever page the test opens
  header: async ({ page }, use) => {
    await use(new SiteHeader(page));
  },
});
