import { test as setup } from "@playwright/test";
import { sharedCustomerFile } from "../helpers/shared-customer.ts";
import { chooseSignInWay } from "../helpers/sign-in.ts";

// The way to get the shared customer, picked once, from the settings
const way = chooseSignInWay();

setup(`get the shared customer: ${way.name}`, async ({ request }) => {
  await way.signIn(request);

  // Save the request's cookies, the session key among them, to the file
  await request.storageState({ path: sharedCustomerFile });
});
