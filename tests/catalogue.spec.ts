import { test, expect } from "@playwright/test";
import { CataloguePage } from "../pages/catalogue-page.ts";

test.describe("the category list", () => {
  test("choosing a category shows it in the heading", async ({ page }) => {
    // Arrange
    const catalogue = new CataloguePage(page);
    await catalogue.goto();

    // Act
    await catalogue.chooseCategory("Travel");

    // Assert
    await expect(catalogue.heading).toHaveText("Travel");
  });

  test("choosing Travel shows 7 products", async ({ page }) => {
    // Arrange
    const catalogue = new CataloguePage(page);
    await catalogue.goto();

    // Act
    await catalogue.chooseCategory("Travel");

    // Assert
    await expect(catalogue.products).toHaveCount(7);
  });

  test("choosing Kitchen puts it in the address", async ({ page }) => {
    // Arrange
    const catalogue = new CataloguePage(page);
    await catalogue.goto();

    // Act
    await catalogue.chooseCategory("Kitchen");

    // Assert
    await expect(page).toHaveURL("/catalogue?category=kitchen");
  });
});

test.describe("the pages of results", () => {
  test("opening page 2 puts it in the address", async ({ page }) => {
    // Arrange
    const catalogue = new CataloguePage(page);
    await catalogue.goto();

    // Act
    await catalogue.openResultsPage(2);

    // Assert
    await expect(page).toHaveURL("/catalogue?page=2");
  });
});

test.describe("the product cards", () => {
  test("opening Cable Organizer shows its page", async ({ page }) => {
    // Arrange
    const catalogue = new CataloguePage(page);
    await catalogue.goto();

    // Act
    await catalogue.openProduct("Cable Organizer");

    // Assert: on the product page, which has no page object yet
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Cable Organizer",
    );
  });

  test("opening Cable Organizer shows its price", async ({ page }) => {
    // Arrange
    const catalogue = new CataloguePage(page);
    await catalogue.goto();

    // Act
    await catalogue.openProduct("Cable Organizer");

    // Assert: on the product page, which has no page object yet
    await expect(page.getByTestId("product-price")).toHaveText("€9.99");
  });
});

test.describe("the search", () => {
  test("searching for Desk shows the three desk products", async ({
    page,
  }) => {
    // Arrange
    const catalogue = new CataloguePage(page);
    await catalogue.goto();

    // Act
    await catalogue.search("Desk");

    // Assert
    await expect(catalogue.products).toHaveCount(3);
    await expect(catalogue.product("Desk Clock")).toBeVisible();
  });

  test("searching for Teapot shows no products", async ({ page }) => {
    // Arrange
    const catalogue = new CataloguePage(page);
    await catalogue.goto();

    // Act
    await catalogue.search("Teapot");

    // Assert
    await expect(page.getByText("No products match")).toBeVisible();
    await expect(catalogue.products).toHaveCount(0);
  });
});

test.describe("when the shop fails", () => {
  test("a catalogue that cannot load says so", async ({ page }) => {
    // Arrange: answer the page's request for products with a 500
    await page.route("**/api/v1/products?*", (route) =>
      route.fulfill({ status: 500 }),
    );
    const catalogue = new CataloguePage(page);

    // Act
    await catalogue.goto();

    // Assert
    await expect(
      page.getByText("Something went wrong. Please try again."),
    ).toBeVisible();
    await expect(catalogue.products).toHaveCount(0);
  });

  test("a slow catalogue says it is loading", async ({ page }) => {
    // Arrange: hold the shop's answer until the test lets it through
    let letTheAnswerThrough = () => {};
    const answerAllowed = new Promise<void>((resolve) => {
      letTheAnswerThrough = resolve;
    });
    await page.route("**/api/v1/products?*", async (route) => {
      await answerAllowed;
      await route.continue();
    });
    const catalogue = new CataloguePage(page);

    // Act
    await catalogue.goto();

    // Assert
    await expect(page.getByText("Loading the catalogue…")).toBeVisible();
    letTheAnswerThrough();
    await expect(catalogue.products).toHaveCount(12);
    await expect(page.getByText("Loading the catalogue…")).toBeHidden();
  });
});
