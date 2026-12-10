import { type APIRequestContext } from "@playwright/test";

// What the shop needs to sign up a new customer
export type SignUpDetails = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

// The accounts API: sign up, sign in, sign out. Each method sends one
// request and hands back the answer; the test checks its status. The
// shop keeps the customer signed in on the request that sent it.
export class AccountsApi {
  readonly request: APIRequestContext;

  constructor(request: APIRequestContext) {
    this.request = request;
  }

  async signUp(customer: SignUpDetails) {
    return this.request.post("/api/v1/auth/sign-up", { data: customer });
  }

  async signIn(email: string, password: string) {
    return this.request.post("/api/v1/auth/sign-in", {
      data: { email, password },
    });
  }

  async signOut() {
    return this.request.post("/api/v1/auth/sign-out");
  }
}
