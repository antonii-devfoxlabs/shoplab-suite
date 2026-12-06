import { test, expect } from "@playwright/test";

test.describe("the category list", () => {
  test("choosing a category shows it in the heading", async ({ page }) => {
    // Arrange
    await page.goto("/catalogue");

    // Act
    await page.getByLabel("Category").selectOption("Travel");

    // Assert
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Travel",
    );
  });

  test("choosing Travel shows 7 products", async ({ page }) => {
    // Arrange
    await page.goto("/catalogue");

    // Act
    await page.getByLabel("Category").selectOption("Travel");

    // Assert
    await expect(page.getByRole("listitem")).toHaveCount(7);
  });

  test("choosing Kitchen puts it in the address", async ({ page }) => {
    // Arrange
    await page.goto("/catalogue");

    // Act
    await page.getByLabel("Category").selectOption("Kitchen");

    // Assert
    await expect(page).toHaveURL("/catalogue?category=kitchen");
  });
});

test.describe("the pages of results", () => {
  test("opening page 2 puts it in the address", async ({ page }) => {
    // Arrange
    await page.goto("/catalogue");

    // Act
    await page.getByRole("link", { name: "2", exact: true }).click();

    // Assert
    await expect(page).toHaveURL("/catalogue?page=2");
  });
});

test.describe("the product cards", () => {
  test("opening Cable Organizer shows its page", async ({ page }) => {
    // Arrange
    await page.goto("/catalogue");

    // Act
    await page
      .getByRole("listitem")
      .filter({ hasText: "Cable Organizer" })
      .getByRole("link")
      .click();

    // Assert
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Cable Organizer",
    );
  });

  test("opening Cable Organizer shows its price", async ({ page }) => {
    // Arrange
    await page.goto("/catalogue");

    // Act
    await page
      .getByRole("listitem")
      .filter({ hasText: "Cable Organizer" })
      .getByRole("link")
      .click();

    // Assert
    await expect(page.getByTestId("product-price")).toHaveText("€9.99");
  });
});

test.describe("the search", () => {
  test("searching for Desk shows the three desk products", async ({
    page,
  }) => {
    // Arrange
    await page.goto("/catalogue");

    // Act
    await page.getByLabel("Search by name").fill("Desk");
    await page.getByRole("button", { name: "Search" }).click();

    // Assert
    await expect(page.getByRole("listitem")).toHaveCount(3);
    await expect(
      page.getByRole("listitem").filter({ hasText: "Desk Clock" }),
    ).toBeVisible();
  });
});

test.describe("when the shop fails", () => {
  test("a catalogue that cannot load says so", async ({ page }) => {
    // Arrange: answer the page's request for products with a 500
    await page.route("**/api/v1/products?*", (route) =>
      route.fulfill({ status: 500 }),
    );

    // Act
    await page.goto("/catalogue");

    // Assert
    await expect(
      page.getByText("Something went wrong. Please try again."),
    ).toBeVisible();
    await expect(page.getByRole("listitem")).toHaveCount(0);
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

    // Act
    await page.goto("/catalogue");

    // Assert
    await expect(page.getByText("Loading the catalogue…")).toBeVisible();
    letTheAnswerThrough();
    await expect(page.getByRole("listitem")).toHaveCount(12);
    await expect(page.getByText("Loading the catalogue…")).toBeHidden();
  });
});
