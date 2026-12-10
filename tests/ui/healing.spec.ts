import { test, expect } from "../../fixtures/shop.ts";
import { cableOrganizer } from "../../domain/products.ts";
import {
  bestMatch,
  fingerprintOf,
  firstThatFinds,
  type Proposal,
} from "../../helpers/healing.ts";

// Tests of the suite's own healers (lessons 2.5.9 and 2.5.10), not of the
// shop. Each test plays a new build: it changes the page in the browser,
// as a developer's change would, then asks a healer to find the button
// again. A heal would fail the test softly, so these tests collect its
// proposal instead, and check it.
test.describe("healing Add to Cart", () => {
  test("a fallback finds it by its test id and proposes the change", async ({
    page,
    productPage,
    header,
  }) => {
    // Arrange: the new build says Add to Basket
    await productPage.goto(cableOrganizer.id);
    await page.getByTestId("product-add-to-cart").evaluate((button) => {
      button.textContent = "Add to Basket";
    });

    // Act: the role and name first, as the strategy says, then the test id
    const proposals: Proposal[] = [];
    const addToCart = await firstThatFinds(
      [
        page.getByRole("button", { name: "Add to Cart" }),
        page.getByTestId("product-add-to-cart"),
      ],
      (proposal) => proposals.push(proposal),
    );
    await addToCart.click();

    // Assert: the right button, and a proposal a person can read
    await expect(header.cartCount).toHaveText("1");
    expect(proposals).toEqual([
      {
        written: "getByRole('button', { name: 'Add to Cart' })",
        healed: "getByTestId('product-add-to-cart')",
        element: '- button "Add to Basket"',
      },
    ]);
  });

  test("a fallback proposes nothing when its first locator finds it", async ({
    page,
    productPage,
  }) => {
    // Arrange: today's build, nothing cut
    await productPage.goto(cableOrganizer.id);

    // Act
    const proposals: Proposal[] = [];
    await firstThatFinds(
      [
        page.getByRole("button", { name: "Add to Cart" }),
        page.getByTestId("product-add-to-cart"),
      ],
      (proposal) => proposals.push(proposal),
    );

    // Assert
    expect(proposals).toEqual([]);
  });

  test("matching finds it from three of its five facts", async ({
    page,
    productPage,
    header,
  }) => {
    // Arrange: remember the button on the old build, then change two facts
    await productPage.goto(cableOrganizer.id);
    const button = page.getByTestId("product-add-to-cart");
    const remembered = await fingerprintOf(button);
    await button.evaluate((element) => {
      element.textContent = "Add to Basket";
      element.setAttribute("data-testid", "product-buy");
    });

    // Act
    const proposals: Proposal[] = [];
    const addToCart = await bestMatch(page, remembered, (proposal) =>
      proposals.push(proposal),
    );
    await addToCart.click();

    // Assert
    await expect(header.cartCount).toHaveText("1");
    expect(proposals).toEqual([
      {
        written: "getByTestId('product-add-to-cart')",
        healed: "getByTestId('product-buy')",
        element: '- button "Add to Basket"',
      },
    ]);
  });

  test("matching refuses when two of the five facts are left", async ({
    page,
    productPage,
  }) => {
    // Arrange: as above, and a div now stands around the button
    await productPage.goto(cableOrganizer.id);
    const button = page.getByTestId("product-add-to-cart");
    const remembered = await fingerprintOf(button);
    await button.evaluate((element) => {
      element.textContent = "Add to Basket";
      element.setAttribute("data-testid", "product-buy");
      element.before(document.createElement("div"));
      element.previousElementSibling?.append(element);
    });

    // Act and assert: no guess, a red with the reason
    await expect(bestMatch(page, remembered)).rejects.toThrow(
      "No element kept 3 of the 5 facts",
    );
  });

  test("matching refuses buttons that look alike", async ({
    page,
    catalogue,
  }) => {
    // Arrange: every card has an Add to Cart; one card's test id changes
    const button = catalogue
      .product(cableOrganizer.name)
      .getByRole("button", { name: "Add to Cart" });
    const remembered = await fingerprintOf(button);
    await button.evaluate((element) => {
      element.setAttribute("data-testid", "catalogue-buy");
    });

    // Act and assert
    await expect(bestMatch(page, remembered)).rejects.toThrow("elements tie");
  });
});
