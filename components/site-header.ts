import { type Locator, type Page } from "@playwright/test";

// The header at the top of every page: the shop's links and the cart badge.
// Every part is found inside the header, never on the whole page.
export class SiteHeader {
  readonly root: Locator;
  readonly catalogueLink: Locator;
  readonly cartLink: Locator;
  readonly cartCount: Locator;

  constructor(page: Page) {
    this.root = page.getByRole("banner");
    this.catalogueLink = this.root.getByRole("link", { name: "Catalogue" });
    this.cartLink = this.root.getByRole("link", { name: "Cart" });
    this.cartCount = this.root.getByLabel("items in the cart");
  }

  async openCatalogue() {
    await this.catalogueLink.click();
  }

  async openCart() {
    await this.cartLink.click();
  }
}
