import { type Locator, type Page } from "@playwright/test";

// What the sign-up form asks for. The test brings the values.
export type SignUpForm = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

// The sign-up page: where its parts are, and what a visitor does there.
// It finds and it acts. It checks nothing: every check stays in the test.
export class SignUpPage {
  readonly page: Page;
  readonly createAccountButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.createAccountButton = page.getByRole("button", {
      name: "Create Account",
    });
  }

  async goto() {
    await this.page.goto("/sign-up");
  }

  async fill(form: SignUpForm) {
    await this.page.getByLabel("First name").fill(form.firstName);
    await this.page.getByLabel("Last name").fill(form.lastName);
    await this.page.getByLabel("Email").fill(form.email);
    await this.page.getByLabel("Password").fill(form.password);
  }

  async createAccount() {
    await this.createAccountButton.click();
  }
}
