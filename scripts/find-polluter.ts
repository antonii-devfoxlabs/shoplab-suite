import { spawnSync } from "node:child_process";
import {
  type JSONReport,
  type JSONReportSuite,
} from "@playwright/test/reporter";

// Finds the test that turns another test red by running before it: the
// polluter. It runs the red test after the first half of the tests that
// run before it, keeps the half that turns it red, and halves that
// again, until one test is left: order bisection (lesson 2.6.4). Every
// run has one worker, so the tests run one after another, in the order
// of their files and lines.
//
//   npm run find-polluter -- <file>:<line>
const victim = (process.argv[2] ?? "").replaceAll("\\", "/");
const cli = "node_modules/@playwright/test/cli.js";

if (!/^tests\/.+:\d+$/.test(victim)) {
  console.error("Name the red test by its file and line:");
  console.error("npm run find-polluter -- tests/ui/catalogue.spec.ts:120");
  process.exit(1);
}

// One run of Playwright, with one worker and the JSON report
function playwright(playwrightArguments: string[]): JSONReport {
  const child = spawnSync(
    process.execPath,
    [cli, "test", "--workers=1", "--reporter=json", ...playwrightArguments],
    {
      encoding: "utf8",
      maxBuffer: 512 * 1024 * 1024,
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  return JSON.parse(child.stdout) as JSONReport;
}

// Every test of a report as file:line, with its status, in the order
// they run. The setup projects run first in every run, so they are left
// out: they are never the suspects.
function testsOf(report: JSONReport) {
  const tests: { location: string; failed: boolean }[] = [];
  function walk(suite: JSONReportSuite) {
    for (const spec of suite.specs) {
      if (spec.file.endsWith(".setup.ts")) {
        continue;
      }
      const file = `tests/${spec.file.replaceAll("\\", "/")}`;
      const failed = spec.tests.some(
        (test) => test.status === "unexpected" || test.status === "flaky",
      );
      tests.push({ location: `${file}:${spec.line}`, failed });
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

// Runs the red test after the tests given, and says if it was red
function redAfter(before: string[]): boolean {
  const tests = testsOf(playwright([...before, victim]));
  return tests.some((test) => test.location === victim && test.failed);
}

// The tests a one-worker run starts before the red test. Tests made in
// a loop share a line, so each line counts once.
const order = [
  ...new Set(testsOf(playwright(["--list"])).map((test) => test.location)),
];
const position = order.indexOf(victim);
if (position === -1) {
  console.error(`No test starts at ${victim}.`);
  console.error("Give the line the report prints for the red test.");
  process.exit(1);
}
let suspects = order.slice(0, position);
console.log(`${suspects.length} tests run before ${victim}.`);

if (redAfter([])) {
  console.log("It is red on its own: its cause is not another test.");
  process.exit(1);
}
if (!redAfter(suspects)) {
  console.log(
    `It is green after all ${suspects.length} of them: ` +
      "in this order, no test before it turns it red.",
  );
  process.exit(1);
}

let step = 1;
while (suspects.length > 1) {
  const firstHalf = suspects.slice(0, Math.ceil(suspects.length / 2));
  const red = redAfter(firstHalf);
  console.log(
    `Step ${step}: after the first ${firstHalf.length} ` +
      `of ${suspects.length}, it is ${red ? "red" : "green"}.`,
  );
  suspects = red ? firstHalf : suspects.slice(firstHalf.length);
  step++;
}

const [polluter] = suspects;
const confirmed = redAfter([polluter]);
console.log(
  confirmed
    ? `Red after this test alone: ${polluter}`
    : `Not red after ${polluter} alone: it takes more than one test.`,
);
process.exitCode = confirmed ? 0 : 1;
