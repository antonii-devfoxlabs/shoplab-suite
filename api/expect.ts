import {
  expect as baseExpect,
  type APIResponse,
  type Response,
} from "@playwright/test";
import { z } from "zod";
import { apiErrorSchema } from "./api-error.ts";

// The shop's reason for a refusal, in its own words: the error's
// message and code, and each field it refused
async function shopsReason(response: APIResponse | Response) {
  // A body that is not JSON, such as a page that says 404, holds no
  // reason. The status must still reach the report, so it is not read.
  const body: unknown = await response.json().catch(() => null);
  const refusal = z.object({ error: apiErrorSchema }).safeParse(body);
  if (!refusal.success) {
    return "The answer holds no error from the shop.";
  }
  const { code, message, fields = {} } = refusal.data.error;
  const fieldLines = Object.entries(fields).map(
    ([field, problem]) => `\n  ${field}: ${problem}`,
  );
  return `The shop said: ${message} (${code})${fieldLines.join("")}`;
}

// Playwright's expect, with one check of the suite's own. When an
// answer has another status, toHaveStatus names the request and quotes
// the shop's reason, so a stranger can read the red without the code
// (lesson 2.3.8).
export const expect = baseExpect.extend({
  async toHaveStatus(response: APIResponse | Response, expected: number) {
    const actual = response.status();
    const pass = actual === expected;
    const path = new URL(response.url()).pathname;
    const reason = pass ? "" : await shopsReason(response);
    return {
      pass,
      name: "toHaveStatus",
      expected,
      actual,
      message: () =>
        `${path} answered ${actual}; the test expected ${expected}.\n` +
        reason,
    };
  },
});
