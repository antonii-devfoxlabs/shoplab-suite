import { test } from "@playwright/test";
import { expect } from "../../api/expect.ts";
import { codeSentTo } from "../../api/mailbox-api.ts";
import { SignInCodesApi } from "../../api/sign-in-codes-api.ts";
import { settings } from "../../config/settings.ts";

// The services send a sign-in code by email (shoplab-services, SV-6).
// The test reads it from the inbox of their mail server for tests. A shop
// with no such inbox, such as build 1.0 on the web, skips these tests.
test.skip(
  !settings.SHOPLAB_MAILBOX_URL,
  "needs a mail server for tests: run with SHOPLAB_ENV=services",
);

test.describe("signing in with a code", { tag: "@SV-6" }, () => {
  test("the code in the email signs the customer in", async ({ request }) => {
    // Arrange: an address of this test's own, so no other test's email
    // can be the newest one in its inbox
    const email = `lucia.${crypto.randomUUID()}@example.com`;
    const signInCodes = new SignInCodesApi(request);
    await expect(await signInCodes.sendCode(email)).toHaveStatus(202);
    const code = await codeSentTo(request, email);

    // Act
    const response = await signInCodes.signIn(email, code);

    // Assert
    await expect(response).toHaveStatus(200);
  });
});
