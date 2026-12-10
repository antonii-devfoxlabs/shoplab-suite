import { spawnSync } from "node:child_process";
import {
  type JSONReport,
  type JSONReportSuite,
} from "@playwright/test/reporter";

// Checks the quarantine: the flaky tests that run apart from the rest,
// in a pipeline job that cannot turn the run red (lesson 2.6.8). A test
// is in quarantine when it has the tag @quarantine. Each one names its
// owner, the issue that tracks it, and the date it leaves by: repaired,
// or deleted. This command is red when one of them is not true.
//
//   npm run quarantine
const cli = "node_modules/@playwright/test/cli.js";
// No test stays longer than two weeks from the day it is checked
const longestDays = 14;
// A quarantine that keeps growing is a second suite nobody reads
const mostTests = 3;

type Quarantined = {
  location: string;
  title: string;
  tags: string[];
  notes: Map<string, string>;
};

// Every test with the tag, as Playwright lists it, without running it
function quarantinedTests(): Quarantined[] {
  const child = spawnSync(
    process.execPath,
    [cli, "test", "--list", "--grep", "@quarantine", "--reporter=json"],
    {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  const report = JSON.parse(child.stdout) as JSONReport;
  const tests: Quarantined[] = [];
  function walk(suite: JSONReportSuite) {
    for (const spec of suite.specs) {
      if (!spec.tags.includes("quarantine")) {
        continue;
      }
      const notes = new Map<string, string>();
      for (const annotation of spec.tests[0]?.annotations ?? []) {
        notes.set(annotation.type, annotation.description ?? "");
      }
      tests.push({
        location: `tests/${spec.file.replaceAll("\\", "/")}:${spec.line}`,
        title: spec.title,
        tags: spec.tags,
        notes,
      });
    }
    for (const inner of suite.suites ?? []) {
      walk(inner);
    }
  }
  for (const fileSuite of report.suites) {
    walk(fileSuite);
  }
  return tests;
}

// Today as YYYY-MM-DD, in UTC: the pipeline's clock and yours agree on
// it, wherever you are
const today = new Date().toISOString().slice(0, 10);

// Whole days from today to a date written as YYYY-MM-DD
function daysUntil(date: string): number {
  return (Date.parse(date) - Date.parse(today)) / 86_400_000;
}

// "14 days left", "1 day left", "2 days past"
function daysWord(days: number): string {
  const count = Math.abs(days);
  const unit = count === 1 ? "day" : "days";
  return days < 0 ? `${count} ${unit} past` : `${count} ${unit} left`;
}

const problems: string[] = [];
const tests = quarantinedTests();

for (const test of tests) {
  const owner = test.notes.get("owner") ?? "";
  const issue = test.notes.get("issue") ?? "";
  const until = test.notes.get("until") ?? "";
  const name = `${test.location} › ${test.title}`;
  if (owner === "") {
    problems.push(`${name}: no owner. Name the person who repairs it.`);
  }
  if (issue === "") {
    problems.push(`${name}: no issue. Link what is known so far.`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(until) || Number.isNaN(daysUntil(until))) {
    problems.push(`${name}: no date to leave by (until: YYYY-MM-DD).`);
  } else if (daysUntil(until) < 0) {
    problems.push(
      `${name}: its date, ${until}, has passed. Repair it or delete it.`,
    );
  } else if (daysUntil(until) > longestDays) {
    problems.push(`${name}: ${until} is more than ${longestDays} days away.`);
  }
  if (test.tags.includes("smoke")) {
    problems.push(
      `${name}: a smoke test never waits in quarantine. Repair it now.`,
    );
  }
}
if (tests.length > mostTests) {
  problems.push(
    `${tests.length} tests in quarantine; at most ${mostTests}. Repair one first.`,
  );
}

for (const test of tests) {
  const until = test.notes.get("until") ?? "";
  const left = daysUntil(until);
  console.log(`${test.location} › ${test.title}`);
  console.log(
    `  owner ${test.notes.get("owner") ?? "none"}, until ${until || "none"}` +
      (Number.isNaN(left) ? "" : ` (${daysWord(left)})`) +
      `, issue ${test.notes.get("issue") ?? "none"}`,
  );
}
console.log(
  `${tests.length} in quarantine (at most ${mostTests}), today ${today}`,
);

if (problems.length > 0) {
  console.error("");
  for (const problem of problems) {
    console.error(problem);
  }
  process.exit(1);
}
