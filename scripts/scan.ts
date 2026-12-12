import { spawn } from "node:child_process";
import { resolve } from "node:path";

// Runs ZAP's baseline scan (lesson 2.9.8, docs/security.md) in Docker
// against a shop on this machine: by default the services of
// shoplab-services, started with docker compose up --build --wait. ZAP
// visits the shop's pages and reads every answer for known weak spots;
// it attacks nothing. Its rules are in scan/rules.tsv, and its report
// goes to scan/report.html. Anything after -- goes to ZAP:
//
//   npm run scan
//   npm run scan -- -t http://host.docker.internal:3561
//
// In a container, localhost is the container itself, so ZAP reaches
// the shop as host.docker.internal; --add-host gives that name on Linux
// too. ZAP writes its report as its own user, so on Linux the scan
// folder must be writable by others: chmod a+w scan.
// Pinned by digest, as the CI images are (lesson 2.8.2)
const image =
  "zaproxy/zap-stable:2.17.1@sha256:d0fa70b1d435b883ed66ab97f8b50a5406dc75e9fbaeef80a8884293c8f9437c";
const localShop = "http://host.docker.internal:3570/api/v1/products";

const extra = process.argv.slice(2);
const targetAt = extra.indexOf("-t");
const target = targetAt === -1 ? localShop : extra[targetAt + 1];

// A scan of a shop you do not own is an attack on it. This one runs only
// against this machine
const localHosts = ["localhost", "127.0.0.1", "host.docker.internal"];
if (!localHosts.includes(new URL(target).hostname)) {
  console.error(
    `A scan runs only against a shop on this machine, not ${target}`,
  );
  process.exit(3);
}

const zap = spawn(
  "docker",
  [
    "run",
    "--rm",
    "--add-host",
    "host.docker.internal:host-gateway",
    "--volume",
    `${resolve("scan")}:/zap/wrk:rw`,
    image,
    "zap-baseline.py",
    ...(targetAt === -1 ? ["-t", localShop] : []),
    "-c",
    "rules.tsv",
    "-r",
    "report.html",
    ...extra,
  ],
  { stdio: "inherit" },
);
// ZAP's own exit code: 0 all passed, 1 a FAIL, 2 only WARNs, 3 an error
zap.on("exit", (code) => process.exit(code ?? 3));
