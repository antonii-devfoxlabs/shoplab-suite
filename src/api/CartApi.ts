import { expect, type APIRequestContext } from '@playwright/test';

// Puts products in the cart through the shop's API, so a spec about
// the cart page starts with a full cart in one quick step.
export class CartApi {
    readonly request: APIRequestContext;

    constructor(request: APIRequestContext) {
        this.request = request;
    }

    async add(productId: number, quantity = 1) {
        const response = await this.request.post('/api/v1/cart/items', {
            data: { productId, quantity },
        });
        expect(response.status()).toBe(201);
    }
}
