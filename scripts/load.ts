import { spawn } from "node:child_process";
import { resolve } from "node:path";

// Runs the load test, load/browse.ts (lesson 2.9.5), with k6 in Docker,
// against the services on this machine. Start them first, in
// shoplab-services: docker compose up --build --wait. Anything after --
// goes to k6:
//
//   npm run load
//   npm run load -- --vus 1 --duration 10s
//
// In a container, localhost is the container itself, so k6 reaches the
// shop as host.docker.internal; --add-host gives that name on Linux too.
// The pipeline's load job runs the same image: upgrade it there, here
// and @types/k6 in one pull request.
const image = "grafana/k6:2.4.0";

const k6 = spawn(
  "docker",
  [
    "run",
    "--rm",
    "--add-host",
    "host.docker.internal:host-gateway",
    "--volume",
    `${resolve("load")}:/load`,
    image,
    "run",
    "--quiet",
    ...process.argv.slice(2),
    "/load/browse.ts",
  ],
  { stdio: "inherit" },
);
// k6's own exit code: 99 when a threshold was crossed
k6.on("exit", (code) => process.exit(code ?? 1));
