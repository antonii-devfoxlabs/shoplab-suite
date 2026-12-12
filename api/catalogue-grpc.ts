import { fileURLToPath } from "node:url";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import { z } from "zod";

// The client is built from the schema when the run starts: our copy of
// the service team's file, contracts/catalogue.proto. proto3 lets a
// server leave out a field that holds its default (false, 0 or ""), and
// `defaults: true` fills it in, so a test reads false, never undefined
const definition = protoLoader.loadSync(
  fileURLToPath(new URL("../contracts/catalogue.proto", import.meta.url)),
  { defaults: true },
);
const loaded = grpc.loadPackageDefinition(definition) as unknown as {
  shoplab: {
    catalogue: { v1: { Catalogue: grpc.ServiceClientConstructor } };
  };
};
const { Catalogue } = loaded.shoplab.catalogue.v1;

type ProductCallback = (
  problem: grpc.ServiceError | null,
  product?: unknown,
) => void;

type CatalogueClient = grpc.Client & {
  getProduct: (
    request: { id: number },
    options: grpc.CallOptions,
    callback: ProductCallback,
  ) => void;
};

// A product as the schema names it: the price in cents
const productSchema = z.object({
  id: z.number(),
  name: z.string(),
  priceCents: z.number(),
  inStock: z.boolean(),
});

export type CatalogueProduct = z.infer<typeof productSchema>;

// A gRPC answer: the status by name, "OK" or one such as "NOT_FOUND",
// the server's details, and the message when there is one
export type GrpcAnswer<Message> = {
  status: string;
  details: string;
  message?: Message;
};

// How long a call may take before the client stops waiting
const deadlineMs = 2000;

// The catalogue's gRPC door (SV-13). Each method hands back the answer;
// the test checks its status, as it does an HTTP answer's.
export class CatalogueGrpc {
  readonly client: CatalogueClient;

  // address: host:port, as SHOPLAB_GRPC_ADDRESS gives it
  constructor(address: string) {
    this.client = new Catalogue(
      address,
      // A test environment on this machine, without encryption
      grpc.credentials.createInsecure(),
    ) as unknown as CatalogueClient;
  }

  getProduct(id: number): Promise<GrpcAnswer<CatalogueProduct>> {
    return new Promise((resolve) => {
      // Every call gets a deadline: without one, a server that never
      // answers holds the test until the test's own timeout
      const deadline = Date.now() + deadlineMs;
      this.client.getProduct({ id }, { deadline }, (problem, product) => {
        if (problem !== null) {
          resolve({
            status: grpc.status[problem.code],
            details: problem.details,
          });
          return;
        }
        resolve({
          status: "OK",
          details: "",
          message: productSchema.parse(product),
        });
      });
    });
  }

  close() {
    this.client.close();
  }
}
