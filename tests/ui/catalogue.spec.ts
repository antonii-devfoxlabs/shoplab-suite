import { test, expect } from "../../fixtures/shop.ts";
import { ProductsApi, readProductList } from "../../api/products-api.ts";
import { productsIn } from "../../helpers/catalogue.ts";
import { CataloguePage } from "../../pages/catalogue-page.ts";

test.describe("the category list", { tag: "@SL-3" }, () => {
  test("choosing a category shows it in the heading", async ({
    catalogue,
  }) => {
    // Act
    await catalogue.chooseCategory("Travel");

    // Assert
    await expect(catalogue.heading).toHaveText("Travel");
  });

  test("choosing Travel shows only Travel products", async ({
    catalogue,
    request,
  }) => {
    // Arrange: a Travel product as the shop lists it today. The test did
    // not make it, so it reads it rather than naming it (lesson 2.5.10).
    const answer = await new ProductsApi(request).searchIn("travel", "");
    await expect(answer).toHaveStatus(200);
    const [aTravelProduct] = (await readProductList(answer)).products;

    // Act
    await catalogue.chooseCategory("Travel");

    // Assert: a Travel product is there, then a Desk product is not.
    // Not how many: a new Travel product is not a defect (lesson 2.5.7).
    await expect(catalogue.product(aTravelProduct.name)).toBeVisible();
    await expect(catalogue.product("Desk Mat")).toHaveCount(0);
  });

  test("choosing Kitchen puts it in the address", async ({
    catalogue,
    page,
  }) => {
    // Act
    await catalogue.chooseCategory("Kitchen");

    // Assert
    await expect(page).toHaveURL("/catalogue?category=kitchen");
  });

  test("choosing Stationery lists its products in the shop's order", async ({
    catalogue,
    request,
  }) => {
    // Arrange: the Stationery products, as the products API lists them
    const stationery = await productsIn(request, "stationery");

    // Act
    await catalogue.chooseCategory("Stationery");

    // Assert: the page lists the same products, in the same order
    await expect(catalogue.products).toContainText(
      stationery.map((product) => product.name),
    );
  });
});

test.describe("the pages of results", { tag: "@SL-3" }, () => {
  test("opening page 2 puts it in the address", async ({
    catalogue,
    page,
  }) => {
    // Act
    await catalogue.openResultsPage(2);

    // Assert
    await expect(page).toHaveURL("/catalogue?page=2");
  });
});

test.describe("the product cards", { tag: "@SL-3" }, () => {
  test(
    "opening Cable Organizer shows its page",
    { tag: "@smoke" },
    async ({ catalogue, productPage }) => {
      // Act
      await catalogue.openProduct("Cable Organizer");

      // Assert: on the product page
      await expect(productPage.heading).toHaveText("Cable Organizer");
    },
  );

  test("opening Cable Organizer shows its price", async ({
    catalogue,
    productPage,
  }) => {
    // Act
    await catalogue.openProduct("Cable Organizer");

    // Assert: on the product page
    await expect(productPage.price).toHaveText("€9.99");
  });
});

test.describe("the search", { tag: "@SL-3" }, () => {
  test("searching for Desk shows only products with Desk in the name", async ({
    catalogue,
  }) => {
    // Act
    await catalogue.search("Desk");

    // Assert: Baker's Twine, first in the whole catalogue, is gone, and a
    // Desk product is there. Not how many (lesson 2.5.7). Desk Mat is on
    // the first page before any search, so check it only once the list
    // has changed: then it is the search's result.
    await expect(catalogue.product("Baker's Twine")).toHaveCount(0);
    await expect(catalogue.product("Desk Mat")).toBeVisible();
  });

  test("searching for Teapot shows no products", async ({
    catalogue,
    page,
  }) => {
    // Act
    await catalogue.search("Teapot");

    // Assert
    await expect(page.getByText("No products match")).toBeVisible();
    await expect(catalogue.products).toHaveCount(0);
  });

  test("a second search replaces the first one", async ({
    catalogue,
    page,
  }) => {
    // Arrange: a first search, and its result on the page
    await catalogue.search("Teapot");
    await expect(page.getByText("No products match")).toBeVisible();

    // Act: select the first words and type over them, as a shopper does:
    // Ctrl + A on Windows and Linux, Cmd + A on a Mac (lesson 10.3)
    await catalogue.searchBox.press("ControlOrMeta+A");
    await catalogue.searchBox.pressSequentially("Desk");
    await catalogue.searchButton.click();

    // Assert: the second search's result, and no trace of the first
    await expect(catalogue.product("Desk Mat")).toBeVisible();
    await expect(page.getByText("No products match")).toHaveCount(0);
  });

  test("searching for Notebook shows Dotted Notebook", async ({
    catalogue,
  }) => {
    // Act
    await catalogue.search("Notebook");

    // Assert: the list has changed, then the product is in it. Dotted
    // Notebook is on the first page before any search too.
    await expect(catalogue.product("Baker's Twine")).toHaveCount(0);
    await expect(catalogue.product("Dotted Notebook")).toBeVisible();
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

test.describe("the cards' Add to Cart buttons", { tag: "@SL-4" }, () => {
  test("adding two products makes the badge say 2", async ({ catalogue }) => {
    // Act
    await catalogue.addToCart("Cable Organizer");
    await catalogue.addToCart("Desk Mat");

    // Assert
    await expect(catalogue.header.cartCount).toHaveText("2");
  });
});
