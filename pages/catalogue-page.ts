import { type Locator, type Page } from "@playwright/test";
import { SiteHeader } from "../components/site-header.ts";

// The catalogue page: where its parts are, and what a shopper does there.
// It finds and it acts. It checks nothing: every check stays in the test.
export class CataloguePage {
  readonly page: Page;
  readonly heading: Locator;
  readonly category: Locator;
  readonly searchBox: Locator;
  readonly searchButton: Locator;
  readonly products: Locator;
  readonly header: SiteHeader;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { level: 1 });
    this.category = page.getByLabel("Category");
    this.searchBox = page.getByLabel("Search by name");
    this.searchButton = page.getByRole("button", { name: "Search" });
    this.products = page.getByRole("listitem");
    this.header = new SiteHeader(page);
  }

  async goto() {
    await this.page.goto("/catalogue");
  }

  // One product's card, found by the product's name
  product(name: string) {
    return this.products.filter({ hasText: name });
  }

  // The link on that card, which opens the product's own page
  productLink(name: string) {
    return this.product(name).getByRole("link");
  }

  async chooseCategory(name: string) {
    await this.category.selectOption(name);
  }

  async search(text: string) {
    await this.searchBox.fill(text);
    await this.searchButton.click();
  }

  async openResultsPage(pageNumber: number) {
    await this.page
      .getByRole("link", { name: `${pageNumber}`, exact: true })
      .click();
  }

  async openProduct(name: string) {
    await this.productLink(name).click();
  }

  // By the product's name, so it is never mixed up with the product
  // page's addToCart, which takes a quantity
  async addToCartByName(name: string) {
    await this.product(name)
      .getByRole("button", { name: "Add to Cart" })
      .click();
  }
}
