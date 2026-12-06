import { expect, test } from '../src/fixtures.ts';
import { products } from '../src/data/products.ts';

test.describe('Cart', { tag: '@cart' }, () => {
    test('should update the line total when the quantity changes', async ({
        cartApi,
        cartPage,
    }) => {
        await test.step('a cart with one Desk Mat', async () => {
            await cartApi.add(products.deskMat.id);
            await cartPage.open();
        });

        await test.step('change the quantity to 2', async () => {
            await cartPage.setQuantity(products.deskMat.name, 2);
        });

        await test.step('the line costs twice the price', async () => {
            await expect(cartPage.row(products.deskMat.name)).toContainText(
                '€44.00',
            );
        });
    });

    test('should keep the other lines when one is removed', async ({
        cartApi,
        cartPage,
    }) => {
        await test.step('a cart with a Cable Organizer and a Desk Mat', async () => {
            await cartApi.add(products.cableOrganizer.id);
            await cartApi.add(products.deskMat.id);
            await cartPage.open();
        });

        await test.step('remove the Desk Mat', async () => {
            await cartPage.remove(products.deskMat.name);
        });

        await test.step('only the Cable Organizer is left', async () => {
            await expect(cartPage.row(products.deskMat.name)).toHaveCount(0);
            await expect(
                cartPage.row(products.cableOrganizer.name),
            ).toHaveCount(1);
        });
    });
});
