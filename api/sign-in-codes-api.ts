import { type APIRequestContext } from "@playwright/test";

// The sign-in codes API of the services (shoplab-services, SV-6): a
// customer asks for a code by email, then signs in with it. Each method
// hands back the answer; the test checks its status.
export class SignInCodesApi {
  readonly request: APIRequestContext;

  constructor(request: APIRequestContext) {
    this.request = request;
  }

  async sendCode(email: string) {
    return this.request.post("/api/v1/auth/sign-in-codes", {
      data: { email },
    });
  }

  async signIn(email: string, code: string) {
    return this.request.post("/api/v1/auth/sign-in-with-code", {
      data: { email, code },
    });
  }
}
