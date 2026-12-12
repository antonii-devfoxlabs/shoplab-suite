import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { z } from "zod";

// Every setting the suite reads, and what each one may hold. A name
// that is not on this list, or a value that does not fit, stops the run
// before any test starts (lesson 2.3.7).
const settingsSchema = z.strictObject({
  SHOPLAB_ENV: z.enum(["web", "services"]),
  SHOPLAB_URL: z.url({
    protocol: /^https?$/,
    error: "Give the shop's whole address, with http:// or https://",
  }),
  SHOPLAB_ACCOUNTS: z.enum(["yes", "none"]),
  SHOPLAB_CUSTOMER_EMAIL: z.email().optional(),
  SHOPLAB_CUSTOMER_PASSWORD: z.string().optional(),
  SHOPLAB_ALLOW_SIGN_UP: z.enum(["yes", "no"]).optional(),
  SHOPLAB_ACCOUNT_POOL: z
    .string()
    .regex(/^[a-z0-9-]+$/, "Use small letters, digits and -, as ana-k7")
    .optional(),
  SHOPLAB_ACCOUNT_POOL_PASSWORD: z.string().optional(),
  // The seed of the random fixture: set it to make a red run's random
  // numbers again (lesson 2.5.4). Unset, each test gets a new one.
  SHOPLAB_SEED: z.coerce
    .number({ error: "Give a seed the run printed, a whole number" })
    .int()
    .min(0)
    .max(2 ** 32 - 1, "Give a seed the run printed, a whole number")
    .optional(),
  // The browser matrix (lesson 2.8.7): all adds Firefox, WebKit and a
  // phone to Chromium. Unset, a run uses Chromium alone
  SHOPLAB_BROWSERS: z.enum(["chromium", "all"]).optional(),
  // A remote browser (lesson 2.8.8): the address of a browser server,
  // such as ws://127.0.0.1:3000/ from npm run browser-server. Unset,
  // each worker starts its own browser on this machine
  SHOPLAB_BROWSER_SERVER: z
    .url({
      protocol: /^wss?$/,
      error: "Give the server's whole address, with ws:// or wss://",
    })
    .optional(),
  // The catalogue's gRPC door, as host:port (lesson 2.9.10). Only the
  // services have one; build 1.0 on the web speaks HTTP alone
  SHOPLAB_GRPC_ADDRESS: z
    .string()
    .regex(/^[a-z0-9.-]+:[0-9]+$/, "Give host:port, as localhost:3577")
    .optional(),
  // The shop's message broker, where its events go (lesson 2.9.11). Only
  // the services have one, as amqp://user:password@host:port
  SHOPLAB_EVENTS_URL: z
    .url({
      protocol: /^amqps?$/,
      error: "Give the broker's whole address, with amqp:// or amqps://",
    })
    .optional(),
  // The order feed, a WebSocket that sends each new order (lesson
  // 2.9.11). Only the services have one
  SHOPLAB_ORDER_FEED_URL: z
    .url({
      protocol: /^wss?$/,
      error: "Give the feed's whole address, with ws:// or wss://",
    })
    .optional(),
  // The shop's database, read as a role that changes nothing (lesson
  // 2.9.12). Only the services give the suite one, as
  // postgres://user:password@host:port/database
  SHOPLAB_DATABASE_URL: z
    .url({
      protocol: /^postgres(ql)?$/,
      error: "Give the database's whole address, with postgres://",
    })
    .optional(),
  // The inbox of a mail server for tests, where the shop's emails land.
  // Only a test environment has one (lesson 2.4.7).
  SHOPLAB_MAILBOX_URL: z
    .url({
      protocol: /^https?$/,
      error: "Give the inbox's whole address, with http:// or https://",
    })
    .optional(),
});

export type Settings = z.infer<typeof settingsSchema>;

// The settings in one layer: only the names that start with SHOPLAB_.
// An empty value counts as not set, as in .env.example.
function shoplabSettings(values: Record<string, string | undefined>) {
  return Object.fromEntries(
    Object.entries(values).filter(
      ([name, value]) => name.startsWith("SHOPLAB_") && value,
    ),
  );
}

function readLayer(file: string) {
  if (!existsSync(file)) {
    return {};
  }
  return shoplabSettings(parseEnv(readFileSync(file, "utf8")));
}

// The layers, from the bottom up. A later layer wins: the terminal over
// your .env, and your .env over the environment's file.
const inTheTerminal = shoplabSettings(process.env);
const inYourFile = readLayer(".env");
const environment =
  inTheTerminal.SHOPLAB_ENV ?? inYourFile.SHOPLAB_ENV ?? "web";
const inTheEnvironment = readLayer(`config/${environment}.env`);

const result = settingsSchema.safeParse({
  SHOPLAB_ENV: environment,
  ...inTheEnvironment,
  ...inYourFile,
  ...inTheTerminal,
});
if (!result.success) {
  throw new Error(
    `The settings are wrong:\n${z.prettifyError(result.error)}`,
  );
}

// The only settings the suite uses, read and checked once
export const settings: Settings = result.data;

// GitHub sets CI on its own runners. It is not a ShopLab setting.
export const runsOnCi = Boolean(process.env.CI);
