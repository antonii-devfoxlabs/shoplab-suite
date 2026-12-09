import { test as setup } from "@playwright/test";
import { chooseSignInWay } from "../helpers/sign-in.ts";

// The file this setup writes, and the signed-in tests read
const customerFile = "playwright/.auth/customer.json";

// The way to get the shared customer, picked once, from the settings
const way = chooseSignInWay();

setup(`get the shared customer: ${way.name}`, async ({ request }) => {
  await way.signIn(request);

  // Save the request's cookies, the session key among them, to the file
  await request.storageState({ path: customerFile });
});
