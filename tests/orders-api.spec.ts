import { test, expect, type APIRequestContext } from "@playwright/test";

// Signs up a new invented customer. The shop signs them in at once.
async function signUpCustomer(request: APIRequestContext) {
  const email = `ana.${Date.now()}@example.com`;
  const response = await request.post("/api/v1/auth/sign-up", {
    data: {
      firstName: "Ana",
      lastName: "Lopez",
      email,
      password: "practice-only",
    },
  });
  expect(response.status()).toBe(201);
  return email;
}

test.describe("the orders API", () => {
  test("a new customer has no orders yet", async ({ request }) => {
    // Arrange
    await signUpCustomer(request);

    // Act
    const response = await request.get("/api/v1/orders");

    // Assert
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.orders).toEqual([]);
  });

  test("a customer who signs in again can read the orders", async ({
    request,
  }) => {
    // Arrange
    const email = await signUpCustomer(request);
    await request.post("/api/v1/auth/sign-out");

    // Act
    const signIn = await request.post("/api/v1/auth/sign-in", {
      data: { email, password: "practice-only" },
    });

    // Assert
    expect(signIn.status()).toBe(200);
    const response = await request.get("/api/v1/orders");
    expect(response.status()).toBe(200);
  });
});
