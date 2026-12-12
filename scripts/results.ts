import { existsSync, readFileSync } from "node:fs";
// Types only, so Node.js drops this line when it runs the file: the
// report job, which can write, installs no packages (lesson 2.8.6)
import type { JSONReport, JSONReportSuite } from "@playwright/test/reporter";

// What the report job knows about one run of the pipeline (lesson
// 2.8.4): each test job's outcome, as GitHub gives it, and its tests'
// results, as Playwright wrote them to results.json. The report job
// downloads every job's results.json into a folder of its own:
//
//   results/test-results/results.json
//   results/services-results/results.json
//   results/visual-results/results.json
//   results/browsers-results/results.json

// A test that was not green, and what went wrong, in one line
export type NotGreen = {
  name: string;
  verdict: "failed" | "flaky";
  where: string;
  error: string;
};

export type JobResult = {
  job: string;
  // GitHub's word for how the job ended: success, failure, cancelled
  // or skipped
  outcome: string;
  // Missing when the job ended before Playwright wrote its results
  counts?: {
    passed: number;
    failed: number;
    flaky: number;
    skipped: number;
    seconds: number;
  };
  notGreen: NotGreen[];
};

// A run is red when any of its test jobs failed, or ended before its
// tests did. A skipped job is not red: the night skips the services
// on purpose (2.8.3)
export function isRed(jobs: JobResult[]): boolean {
  return jobs.some(
    (job) => job.outcome === "failure" || job.outcome === "cancelled",
  );
}

// Reads "test=success services=failure" and each job's results.json
export function readResults(folder: string, outcomes: string[]): JobResult[] {
  return outcomes.map((pair) => {
    const [job, outcome] = pair.split("=");
    const file = `${folder}/${job}-results/results.json`;
    if (!existsSync(file)) {
      return { job, outcome, notGreen: [] };
    }
    const report = JSON.parse(readFileSync(file, "utf8")) as JSONReport;
    return {
      job,
      outcome,
      counts: {
        passed: report.stats.expected,
        failed: report.stats.unexpected,
        flaky: report.stats.flaky,
        skipped: report.stats.skipped,
        seconds: Math.round(report.stats.duration / 100) / 10,
      },
      notGreen: notGreenTests(report),
    };
  });
}

function notGreenTests(report: JSONReport): NotGreen[] {
  const found: NotGreen[] = [];
  function walk(suite: JSONReportSuite, titles: string[]) {
    for (const spec of suite.specs) {
      for (const test of spec.tests) {
        if (test.status !== "unexpected" && test.status !== "flaky") {
          continue;
        }
        const file = `tests/${spec.file.replaceAll("\\", "/")}`;
        const message = test.results[0]?.error?.message ?? "";
        // The browser matrix runs one test in three projects: the name
        // says which one went red. Chromium's tests keep their old names,
        // so the history still finds them (lesson 2.8.7)
        const project =
          test.projectName === "chromium" ? "" : ` [${test.projectName}]`;
        found.push({
          name: [file, ...titles, spec.title].join(" › ") + project,
          verdict: test.status === "flaky" ? "flaky" : "failed",
          where: `${file}:${spec.line}`,
          error: whatWentWrong(message),
        });
      }
    }
    for (const inner of suite.suites ?? []) {
      walk(inner, [...titles, inner.title]);
    }
  }
  for (const fileSuite of report.suites) {
    walk(fileSuite, []);
  }
  return found;
}

// The error's first line, and its Expected and Received lines when it
// has them, without the colours of a terminal
function whatWentWrong(message: string): string {
  // The escape character starts each colour code in the message
  const colour = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g");
  const lines = message
    .replace(colour, "")
    .split("\n")
    .map((line) => line.trim());
  const values = lines.filter(
    (line) => line.startsWith("Expected") || line.startsWith("Received"),
  );
  return [lines[0], ...values].join(" ");
}
