import { type APIRequestContext, type APIResponse } from "@playwright/test";
import { z } from "zod";
import { expect } from "./expect.ts";

// One error of a GraphQL answer: a message for people and, for an error
// in a field, the path to that field
const graphqlErrorSchema = z.object({
  message: z.string(),
  path: z.array(z.union([z.string(), z.number()])).optional(),
});

export type GraphqlError = z.infer<typeof graphqlErrorSchema>;

// Every GraphQL answer: `data` with the fields the query asked for,
// `errors` when something went wrong, or both. The status is 200 either
// way, so a test reads `errors` before `data` (lesson 2.9.10)
const graphqlAnswerSchema = z.object({
  data: z.unknown().optional(),
  errors: z.array(graphqlErrorSchema).optional(),
});

// The catalogue's GraphQL door (SV-12): one path for every question.
// The query names the fields; the variables carry the values.
export class CatalogueGraphql {
  readonly request: APIRequestContext;

  constructor(request: APIRequestContext) {
    this.request = request;
  }

  async ask(query: string, variables: Record<string, unknown> = {}) {
    return this.request.post("/graphql", { data: { query, variables } });
  }
}

// Reads `data` and checks it against the schema of the fields the query
// asked for. An answer with errors stops here, with the shop's messages.
export async function readData<Data>(
  response: APIResponse,
  schema: z.ZodType<Data>,
): Promise<Data> {
  const answer = graphqlAnswerSchema.parse(await response.json());
  expect(answer.errors, "the GraphQL answer's errors").toBeUndefined();
  return schema.parse(answer.data);
}

// Reads `errors`, for a test that expects the shop to refuse
export async function readErrors(
  response: APIResponse,
): Promise<GraphqlError[]> {
  const answer = graphqlAnswerSchema.parse(await response.json());
  expect(answer.errors, "the GraphQL answer's errors").toBeDefined();
  return answer.errors ?? [];
}
