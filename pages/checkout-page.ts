import { type Locator, type Page } from "@playwright/test";

// What the checkout form asks for. The test brings the values.
export type CheckoutForm = {
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  postcode: string;
};

// The checkout page: where its parts are, and what a shopper does there.
// It finds and it acts. It checks nothing: every check stays in the test.
export class CheckoutPage {
  readonly page: Page;
  readonly placeOrderButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.placeOrderButton = page.getByRole("button", { name: "Place Order" });
  }

  async goto() {
    await this.page.goto("/checkout");
  }

  // A field of the form, found by its label: "Phone", "City"
  field(label: string) {
    return this.page.getByLabel(label);
  }

  // Words the page shows: a line of the order summary ("Desk Mat × 1"),
  // or the message under a field the form refuses
  text(words: string) {
    return this.page.getByText(words);
  }

  async fill(form: CheckoutForm) {
    await this.field("Full name").fill(form.fullName);
    await this.field("Phone").fill(form.phone);
    await this.field("Address").fill(form.addressLine);
    await this.field("City").fill(form.city);
    await this.field("Postcode").fill(form.postcode);
  }

  async placeOrder() {
    await this.placeOrderButton.click();
  }
}
