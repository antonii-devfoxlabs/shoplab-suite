import { type Locator, type Page } from '@playwright/test';

export class CataloguePage {
    readonly page: Page;
    readonly searchField: Locator;
    readonly categorySelect: Locator;
    readonly cards: Locator;

    constructor(page: Page) {
        this.page = page;
        this.searchField = page.getByRole('searchbox', {
            name: 'Search by name',
        });
        this.categorySelect = page.getByLabel('Category');
        this.cards = page.getByRole('main').getByRole('listitem');
    }

    async open() {
        await this.page.goto('/catalogue');
    }

    async searchFor(text: string) {
        await this.searchField.fill(text);
        await this.searchField.press('Enter');
    }

    async filterBy(category: string) {
        await this.categorySelect.selectOption(category);
    }

    card(productName: string) {
        return this.cards.filter({ hasText: productName });
    }
}
