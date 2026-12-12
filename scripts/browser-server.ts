import { spawn } from "node:child_process";
import { createRequire } from "node:module";

// Starts a Playwright browser server in Docker, on port 3000 of this
// machine, for a run with SHOPLAB_BROWSER_SERVER=ws://127.0.0.1:3000/
// (lesson 2.8.8). Ctrl + C stops it, and --rm removes the container.
//
//   npm run browser-server
//
// The server must run the same Playwright version as the tests, or the
// tests refuse to connect. So the version comes from the package the
// tests use, never typed by hand: an upgrade moves both ends together.
const require = createRequire(import.meta.url);
const { version } = require("@playwright/test/package.json") as {
  version: string;
};

const image = `mcr.microsoft.com/playwright:v${version}-noble`;
process.stdout.write(`Starting Playwright ${version}'s server: ${image}\n`);

const server = spawn(
  "docker",
  [
    "run",
    "--rm",
    "--init",
    "--ipc=host",
    "--publish",
    "127.0.0.1:3000:3000",
    "--user",
    "pwuser",
    image,
    "npx",
    "-y",
    `playwright@${version}`,
    "run-server",
    "--port",
    "3000",
    "--host",
    "0.0.0.0",
  ],
  { stdio: "inherit" },
);
server.on("exit", (code) => process.exit(code ?? 0));
