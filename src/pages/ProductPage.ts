import { type Locator, type Page } from '@playwright/test';

export class ProductPage {
    readonly page: Page;
    readonly name: Locator;
    readonly price: Locator;
    readonly quantityField: Locator;
    readonly addToCartButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.name = page.getByTestId('product-name');
        this.price = page.getByTestId('product-price');
        this.quantityField = page.getByLabel('Quantity');
        this.addToCartButton = page.getByRole('button', {
            name: 'Add to Cart',
        });
    }

    async open(productId: number) {
        await this.page.goto(`/products/${productId}`);
    }

    async addToCart(quantity: number) {
        await this.quantityField.fill(`${quantity}`);
        await this.addToCartButton.click();
    }
}
