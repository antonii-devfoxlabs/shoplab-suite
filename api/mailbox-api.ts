import {
  test,
  type APIRequestContext,
  type APIResponse,
} from "@playwright/test";
import { z } from "zod";
import { settings } from "../config/settings.ts";
import { expect } from "./expect.ts";

// One email in Mailpit's list: the fields the suite reads. The snippet
// is the start of the email's text.
const inboxSchema = z.object({
  messages: z.array(
    z.object({
      Subject: z.string(),
      Snippet: z.string(),
      Attachments: z.number(),
    }),
  ),
});

// Reads the list of emails out of an answer of Mailpit's search
export async function readInbox(response: APIResponse) {
  return inboxSchema.parse(await response.json());
}

// The inbox of the mail server for tests: Mailpit, in the services. Its
// address comes from the settings, and only a test environment has one.
export class MailboxApi {
  readonly request: APIRequestContext;

  constructor(request: APIRequestContext) {
    this.request = request;
  }

  // The emails to one address, the newest first
  async emailsTo(address: string) {
    return this.request.get(`${settings.SHOPLAB_MAILBOX_URL}/api/v1/search`, {
      params: { query: `to:"${address}"` },
    });
  }
}

// The sign-in code in the newest email to this address. The shop sends
// the email after it answers, so this waits until the email is there.
export async function codeSentTo(
  request: APIRequestContext,
  address: string,
) {
  return test.step(`read the sign-in code sent to ${address}`, async () => {
    const mailbox = new MailboxApi(request);
    let text = "";
    await expect
      .poll(async () => {
        const answer = await mailbox.emailsTo(address);
        const inbox = await readInbox(answer);
        text = inbox.messages[0]?.Snippet ?? "";
        return text;
      })
      .toMatch(/code is \d{6}/);
    // The six digits after "code is "
    return text.split("code is ")[1].slice(0, 6);
  });
}
