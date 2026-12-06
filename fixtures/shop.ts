import { test as base } from "@playwright/test";
import { CataloguePage } from "../pages/catalogue-page.ts";
import { SiteHeader } from "../components/site-header.ts";

// The fixtures every test of the shop's pages can ask for
type ShopFixtures = {
  catalogue: CataloguePage;
  header: SiteHeader;
};

export const test = base.extend<ShopFixtures>({
  // The catalogue page, already open
  catalogue: async ({ page }, use) => {
    const catalogue = new CataloguePage(page);
    await catalogue.goto();
    await use(catalogue);
  },

  // The header of whatever page the test opens
  header: async ({ page }, use) => {
    await use(new SiteHeader(page));
  },
});

export { expect } from "@playwright/test";
