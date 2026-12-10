import { type APIResponse } from "@playwright/test";
import { z } from "zod";

// The body of every error the shop's API sends: a code for programs, a
// message for people, and the fields a form got wrong, if any
export const apiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  fields: z.record(z.string(), z.string()).optional(),
});

export type ApiError = z.infer<typeof apiErrorSchema>;

// Reads the error out of an answer, and checks its shape
export async function readError(response: APIResponse): Promise<ApiError> {
  const body = z
    .object({ error: apiErrorSchema })
    .parse(await response.json());
  return body.error;
}
