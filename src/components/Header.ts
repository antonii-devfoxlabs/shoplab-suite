import { type Locator, type Page } from '@playwright/test';

export class Header {
    readonly root: Locator;
    readonly cartBadge: Locator;

    constructor(page: Page) {
        this.root = page.getByRole('banner');
        this.cartBadge = this.root.getByLabel('items in the cart');
    }
}
