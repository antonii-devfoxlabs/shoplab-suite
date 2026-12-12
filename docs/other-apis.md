# Other APIs: GraphQL and gRPC

ShopLab's services open the catalogue two more ways besides the JSON
API (shoplab-services, SV-12 and SV-13). Build 1.0 on the web has
neither, so these tests run only with `SHOPLAB_ENV=services`.

| Door    | Where                                    | Schema                                           | Tests                                 |
| ------- | ---------------------------------------- | ------------------------------------------------ | ------------------------------------- |
| GraphQL | `POST /graphql`, through the gateway     | `services/catalogue/src/catalogue.graphql` there | `tests/api/catalogue-graphql.spec.ts` |
| gRPC    | `SHOPLAB_GRPC_ADDRESS`, `localhost:3577` | `contracts/catalogue.proto`, our copy            | `tests/api/catalogue-grpc.spec.ts`    |

## What changes, and what does not

The layers stay: a client per door in `api/`, the test in `tests/api/`,
and every answer read through a schema.

- **The client.** GraphQL is one `POST` to one path: the query names the
  fields, the variables carry the values (`api/catalogue-graphql.ts`).
  gRPC needs a client built from the `.proto` file
  (`api/catalogue-grpc.ts`, with `@grpc/grpc-js` and
  `@grpc/proto-loader`), and every call gets a deadline.
- **The schema.** GraphQL sends only the fields a query names, so the
  test's zod schema for them may be strict. gRPC's `.proto` file is the
  contract: when the service team changes theirs, copy it again, then
  run these tests.
- **The checks.** A GraphQL answer is 200 whenever the shop could read
  the question. What went wrong is in `errors`, so `readData` checks
  `errors` before it reads `data`, and `readErrors` reads a refusal.
  A gRPC answer has a status of its own, by name (`OK`, `NOT_FOUND`,
  `INVALID_ARGUMENT`, `DEADLINE_EXCEEDED`), and no HTTP status.

## Running them

```bash
SHOPLAB_ENV=services npx playwright test tests/api/catalogue-graphql.spec.ts tests/api/catalogue-grpc.spec.ts
```

The services must be running (`docker compose up --build --wait` in
shoplab-services). The pipeline's `services` job runs them with the rest
of `tests/api`, against the services at a pinned commit.
