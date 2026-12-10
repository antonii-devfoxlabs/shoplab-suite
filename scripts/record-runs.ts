import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { type JSONReport } from "@playwright/test/reporter";
import { codeVersion, historyFolder } from "./run-history.ts";

// Runs the suite again and again on the same code, and keeps each run's
// verdicts in run-history/, one file per run. npm run flake-rate reads
// them side by side (lesson 2.6.1).
//
//   npm run record-runs -- <runs>                a new history
//   npm run record-runs -- <runs> --add          more runs for this one
//   npm run record-runs -- <runs> <file>         one file's tests only
const runs = Number(process.argv[2] ?? "10");
const adding = process.argv[3] === "--add";
const playwrightArguments = process.argv.slice(adding ? 4 : 3);

if (!adding) {
  rmSync(historyFolder, { recursive: true, force: true });
}
mkdirSync(historyFolder, { recursive: true });

// The code these runs test: the commit, and any change not committed yet
const version = codeVersion();
const cli = "node_modules/@playwright/test/cli.js";

for (let run = 1; run <= runs; run++) {
  process.stdout.write(`Run ${run} of ${runs}: `);
  // Playwright prints the JSON report instead of the list of tests
  const child = spawnSync(
    process.execPath,
    [cli, "test", "--reporter=json", ...playwrightArguments],
    {
      encoding: "utf8",
      maxBuffer: 512 * 1024 * 1024,
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  const report = JSON.parse(child.stdout) as JSONReport;
  const startedAt = report.stats.startTime;
  const file = `${historyFolder}/${startedAt.replaceAll(":", "-")}.json`;
  writeFileSync(file, JSON.stringify({ version, startedAt, report }));

  const { expected, unexpected, flaky, skipped } = report.stats;
  const verdict = unexpected + flaky > 0 ? "red" : "green";
  console.log(
    `${verdict}. ${unexpected} failed, ${expected} passed, ` +
      `${skipped} skipped`,
  );
}
