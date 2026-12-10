import { test } from "@playwright/test";
import { expect } from "../../api/expect.ts";
import { CartApi } from "../../api/cart-api.ts";
import { MailboxApi, readInbox } from "../../api/mailbox-api.ts";
import { finishedQuoteEmail } from "../../api/quote-email-job.ts";
import { deskMat } from "../../domain/products.ts";
import { settings } from "../../config/settings.ts";

// The services email a cart's quote in a background job
// (shoplab-services, SV-10). The test reads the email from the inbox of
// their mail server for tests. A shop with no such inbox, such as build
// 1.0 on the web, skips these tests.
test.skip(
  !settings.SHOPLAB_MAILBOX_URL,
  "needs a mail server for tests: run with SHOPLAB_ENV=services",
);

test.describe("the quote by email", { tag: "@SV-10" }, () => {
  test("the quote reaches the customer's inbox", async ({ request }) => {
    // Arrange: a cart with a Desk Mat, and an address of this test's own
    const email = `kofi.${crypto.randomUUID()}@example.com`;
    const cartApi = new CartApi(request);
    await expect(await cartApi.add(deskMat.id)).toHaveStatus(201);

    // Act: the cart answers at once, and a job sends the email later
    const answer = await cartApi.emailQuote(email);
    await expect(answer).toHaveStatus(202);
    const job = await finishedQuoteEmail(request, answer.headers().location);

    // Assert: the job says it sent the email, or why it could not
    expect(job.problem).toBeUndefined();
    expect(job.status).toBe("sent");
    // The inbox is another system. It shows the email once it has stored
    // it, and nothing says when, so the test asks until it is there.
    const mailbox = new MailboxApi(request);
    await expect
      .poll(async () => {
        const inbox = await readInbox(await mailbox.emailsTo(email));
        return inbox.messages.length;
      })
      .toBe(1);
    const inbox = await readInbox(await mailbox.emailsTo(email));
    expect(inbox.messages[0].Subject).toBe("Your ShopLab quote");
    expect(inbox.messages[0].Attachments).toBe(1);
  });
});
