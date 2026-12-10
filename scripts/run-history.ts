import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import {
  type JSONReport,
  type JSONReportSuite,
} from "@playwright/test/reporter";

// What scripts/record-runs.ts keeps and scripts/flake-rate.ts reads: one
// file per run of the suite (lesson 2.6.1)
export const historyFolder = "run-history";

export type RecordedRun = {
  // The code the run tested: a commit, plus the changes not committed
  version: string;
  startedAt: string;
  report: JSONReport;
};

// A test's verdict in one run, as the run history shows it
export type Verdict = "passed" | "failed" | "skipped";

// The code as it is now: the commit, and a short fingerprint of every
// change not committed yet. Two runs of the same version tested the
// same code.
export function codeVersion(): string {
  const commit = git("rev-parse", "--short", "HEAD");
  const changes =
    git("diff", "HEAD") + git("ls-files", "--others", "--exclude-standard");
  if (changes === "") {
    return commit;
  }
  const fingerprint = createHash("sha1").update(changes).digest("hex");
  return `${commit} + changes ${fingerprint.slice(0, 7)}`;
}

function git(...gitArguments: string[]): string {
  return execFileSync("git", gitArguments, { encoding: "utf8" }).trim();
}

// Every recorded run, oldest first
export function readHistory(): RecordedRun[] {
  if (!existsSync(historyFolder)) {
    return [];
  }
  return readdirSync(historyFolder)
    .filter((name) => name.endsWith(".json"))
    .toSorted()
    .map(
      (name) =>
        JSON.parse(
          readFileSync(`${historyFolder}/${name}`, "utf8"),
        ) as RecordedRun,
    );
}

// Each test of a run and its verdict, by the test's name: its file and
// titles, with / between folders on every system. A test that failed
// and then passed on a retry counts as failed: its first try was red.
export function verdictsOf(run: RecordedRun): Map<string, Verdict> {
  const verdicts = new Map<string, Verdict>();
  function walk(suite: JSONReportSuite, titles: string[]) {
    for (const spec of suite.specs) {
      for (const test of spec.tests) {
        const file = `tests/${spec.file.replaceAll("\\", "/")}`;
        const name = [file, ...titles, spec.title].join(" › ");
        verdicts.set(name, verdictOf(test.status));
      }
    }
    for (const inner of suite.suites ?? []) {
      walk(inner, [...titles, inner.title]);
    }
  }
  for (const fileSuite of run.report.suites) {
    walk(fileSuite, []);
  }
  return verdicts;
}

function verdictOf(
  status: "skipped" | "expected" | "unexpected" | "flaky",
): Verdict {
  if (status === "expected") {
    return "passed";
  }
  if (status === "skipped") {
    return "skipped";
  }
  return "failed";
}
