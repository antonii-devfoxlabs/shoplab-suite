import { type Locator, type Page } from '@playwright/test';

export class CartPage {
    readonly page: Page;
    readonly rows: Locator;

    constructor(page: Page) {
        this.page = page;
        this.rows = page.getByRole('table').getByRole('row');
    }

    async open() {
        await this.page.goto('/cart');
    }

    row(productName: string) {
        return this.rows.filter({ hasText: productName });
    }

    async setQuantity(productName: string, quantity: number) {
        await this.row(productName)
            .getByRole('spinbutton')
            .fill(`${quantity}`);
        await this.row(productName)
            .getByRole('button', { name: 'Update' })
            .click();
    }

    async remove(productName: string) {
        await this.row(productName)
            .getByRole('button', { name: 'Remove' })
            .click();
    }
}
