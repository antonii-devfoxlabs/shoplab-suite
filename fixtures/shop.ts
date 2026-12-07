import { test as base } from "../planted/network.ts";
import { CataloguePage } from "../pages/catalogue-page.ts";
import { ProductPage } from "../pages/product-page.ts";
import { SiteHeader } from "../components/site-header.ts";

// The fixtures every test of the shop's pages can ask for
type ShopFixtures = {
  catalogue: CataloguePage;
  productPage: ProductPage;
  header: SiteHeader;
};

export const test = base.extend<ShopFixtures>({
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

  // The header of whatever page the test opens
  header: async ({ page }, use) => {
    await use(new SiteHeader(page));
  },
});

export { expect } from "@playwright/test";
