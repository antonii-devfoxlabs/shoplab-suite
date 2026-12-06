import { expect, test } from '../src/fixtures.ts';
import { products } from '../src/data/products.ts';

test.describe('Product page', { tag: '@product' }, () => {
    test('should show the name and the price', async ({ productPage }) => {
        await test.step('open the Desk Mat', async () => {
            await productPage.open(products.deskMat.id);
        });

        await test.step('its name and price are shown', async () => {
            await expect(productPage.name).toHaveText(products.deskMat.name);
            await expect(productPage.price).toHaveText(
                products.deskMat.price,
            );
        });
    });

    test('should put the chosen quantity in the cart', async ({
        productPage,
        header,
    }) => {
        await test.step('add three Desk Mats', async () => {
            await productPage.open(products.deskMat.id);
            await productPage.addToCart(3);
        });

        await test.step('the cart badge says 3', async () => {
            await expect(header.cartBadge).toHaveText('3');
        });
    });
});
