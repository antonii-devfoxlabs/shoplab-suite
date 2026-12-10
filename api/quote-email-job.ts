import {
  test,
  type APIRequestContext,
  type APIResponse,
} from "@playwright/test";
import { z } from "zod";
import { expect } from "./expect.ts";

// A quote email's job, as the cart sends it (the services only, SV-10):
// pending until its work is done, then sent, or failed with the problem
const quoteEmailJobSchema = z.object({
  id: z.string(),
  email: z.string(),
  status: z.enum(["pending", "sent", "failed"]),
  problem: z.string().optional(),
});

export type QuoteEmailJob = z.infer<typeof quoteEmailJobSchema>;

// Reads the job out of an answer, and checks its shape
export async function readQuoteEmailJob(
  response: APIResponse,
): Promise<QuoteEmailJob> {
  const body = z
    .object({ job: quoteEmailJobSchema })
    .parse(await response.json());
  return body.job;
}

// Waits until the job at this address has finished, sent or failed, and
// hands it back. It asks the job, never the clock: the job's own status
// is the signal that the work is done. SV-10 promises the email within
// 10 seconds, so that is how long it asks.
export async function finishedQuoteEmail(
  request: APIRequestContext,
  address: string,
): Promise<QuoteEmailJob> {
  return test.step("wait until the quote email's job has finished", async () => {
    await expect
      .poll(
        async () =>
          (await readQuoteEmailJob(await request.get(address))).status,
        {
          message: "the quote email's job finishes within 10 s (SV-10)",
          timeout: 10_000,
          intervals: [250, 500, 1_000],
        },
      )
      .not.toBe("pending");
    // A finished job does not change again, so one more read is safe
    return readQuoteEmailJob(await request.get(address));
  });
}
