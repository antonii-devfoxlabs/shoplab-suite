import { test as base } from '@playwright/test';
import { CartApi } from './api/CartApi.ts';
import { Header } from './components/Header.ts';
import { CartPage } from './pages/CartPage.ts';
import { CataloguePage } from './pages/CataloguePage.ts';
import { ProductPage } from './pages/ProductPage.ts';

type ShopFixtures = {
    cataloguePage: CataloguePage;
    productPage: ProductPage;
    cartPage: CartPage;
    header: Header;
    cartApi: CartApi;
};

// Every spec imports test and expect from here, never from
// @playwright/test, so it can ask for the pages by name.
export const test = base.extend<ShopFixtures>({
    cataloguePage: async ({ page }, use) => {
        await use(new CataloguePage(page));
    },
    productPage: async ({ page }, use) => {
        await use(new ProductPage(page));
    },
    cartPage: async ({ page }, use) => {
        await use(new CartPage(page));
    },
    header: async ({ page }, use) => {
        await use(new Header(page));
    },
    // The page's own request, so the cart it fills is the page's cart
    cartApi: async ({ page }, use) => {
        await use(new CartApi(page.request));
    },
});

export { expect } from '@playwright/test';
