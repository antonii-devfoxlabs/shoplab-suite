import { expect, test } from '../src/fixtures.ts';
import { products } from '../src/data/products.ts';

test.describe('Catalogue', { tag: '@catalogue' }, () => {
    test('should find a product by its full name', async ({
        cataloguePage,
    }) => {
        await test.step('search for the Stoneware Mug', async () => {
            await cataloguePage.open();
            await cataloguePage.searchFor(products.stonewareMug.name);
        });

        await test.step('only the mug is listed, with its price', async () => {
            await expect(cataloguePage.cards).toHaveCount(1);
            await expect(
                cataloguePage.card(products.stonewareMug.name),
            ).toContainText(products.stonewareMug.price);
        });
    });

    test('should list only Garden products when Garden is chosen', async ({
        cataloguePage,
    }) => {
        await test.step('choose the Garden category', async () => {
            await cataloguePage.open();
            await cataloguePage.filterBy('Garden');
        });

        await test.step('the seven Garden products are listed', async () => {
            await expect(cataloguePage.cards).toHaveCount(7);
            await expect(
                cataloguePage.card(products.birdFeeder.name),
            ).toBeVisible();
        });
    });
});
