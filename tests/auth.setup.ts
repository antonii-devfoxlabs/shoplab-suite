import { test as setup, expect } from "@playwright/test";

// The file this setup writes, and the signed-in tests read
const customerFile = "playwright/.auth/customer.json";

setup("sign in the shared customer", async ({ request }) => {
  const email = process.env.SHOPLAB_CUSTOMER_EMAIL;
  if (email) {
    // An account that already exists: its password comes from the
    // settings, never from the code
    const password = process.env.SHOPLAB_CUSTOMER_PASSWORD;
    if (!password) {
      throw new Error("SHOPLAB_CUSTOMER_PASSWORD is empty; see .env.example");
    }
    const signIn = await request.post("/api/v1/auth/sign-in", {
      data: { email, password },
    });
    expect(signIn.status()).toBe(200);
  } else {
    // No account in the settings: sign up a new invented customer
    const signUp = await request.post("/api/v1/auth/sign-up", {
      data: {
        firstName: "Ana",
        lastName: "Lopez",
        email: `ana.${crypto.randomUUID()}@example.com`,
        password: "practice-only",
      },
    });
    expect(signUp.status()).toBe(201);
  }

  // Save the request's cookies, the session key among them, to the file
  await request.storageState({ path: customerFile });
});
