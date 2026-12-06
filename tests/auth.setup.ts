import { test as setup, expect } from "@playwright/test";

// The file this setup writes, and the signed-in tests read
const customerFile = "playwright/.auth/customer.json";

setup("sign up the shared customer", async ({ request }) => {
  const signUp = await request.post("/api/v1/auth/sign-up", {
    data: {
      firstName: "Ana",
      lastName: "Lopez",
      email: `ana.${crypto.randomUUID()}@example.com`,
      password: "practice-only",
    },
  });
  expect(signUp.status()).toBe(201);

  // Save the request's cookies, the session key among them, to the file
  await request.storageState({ path: customerFile });
});
