import { spawnSync } from "node:child_process";
import {
  type JSONReport,
  type JSONReportSuite,
} from "@playwright/test/reporter";
import { owners } from "../config/owners.ts";

// Who answers for which tests (lesson 2.7.7). With no name, it checks
// config/owners.ts: every test file has one owner, and every file named
// there has tests. With a name, it runs that person's test files, and
// passes on whatever follows the name to Playwright.
//
//   npm run owners
//   npm run owners -- Kofi --list
const cli = "node_modules/@playwright/test/cli.js";

// How many tests each test file holds, as Playwright lists them without
// running them. The seed and setup files are left out: every run runs
// them anyway.
function testsByFile(): Map<string, number> {
  const child = spawnSync(
    process.execPath,
    [cli, "test", "--list", "--reporter=json"],
    {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  const report = JSON.parse(child.stdout) as JSONReport;
  const counts = new Map<string, number>();
  function walk(suite: JSONReportSuite) {
    for (const spec of suite.specs) {
      const file = `tests/${spec.file.replaceAll("\\", "/")}`;
      if (!file.endsWith(".setup.ts")) {
        counts.set(file, (counts.get(file) ?? 0) + 1);
      }
    }
    for (const inner of suite.suites ?? []) {
      walk(inner);
    }
  }
  for (const fileSuite of report.suites) {
    walk(fileSuite);
  }
  return counts;
}

function check() {
  const counts = testsByFile();
  const problems: string[] = [];
  const ownerOf = new Map<string, string>();
  for (const [owner, files] of Object.entries(owners)) {
    let tests = 0;
    for (const file of files) {
      const earlier = ownerOf.get(file);
      if (earlier !== undefined) {
        problems.push(`${file}: owned by ${earlier} and ${owner}. Keep one.`);
      }
      ownerOf.set(file, owner);
      if (!counts.has(file)) {
        problems.push(`${file}: in config/owners.ts, but it has no tests.`);
      }
      tests += counts.get(file) ?? 0;
    }
    console.log(
      `${owner.padEnd(6)} ${String(files.length).padStart(2)} files ` +
        `${String(tests).padStart(3)} tests`,
    );
  }
  for (const file of counts.keys()) {
    if (!ownerOf.has(file)) {
      problems.push(`${file}: no owner. Add it to config/owners.ts.`);
    }
  }
  const owned = [...counts.keys()].filter((file) => ownerOf.has(file));
  console.log(`${owned.length} of ${counts.size} test files have an owner`);
  if (problems.length > 0) {
    console.error("");
    for (const problem of problems) {
      console.error(problem);
    }
    process.exit(1);
  }
}

// Runs one owner's test files, with the rest of the command line
function runTestsOf(owner: string, playwrightArguments: string[]) {
  const files = owners[owner];
  if (files === undefined) {
    const names = Object.keys(owners).join(", ");
    console.error(`No owner called ${owner}. The owners: ${names}.`);
    process.exit(1);
  }
  const child = spawnSync(
    process.execPath,
    [cli, "test", ...files, ...playwrightArguments],
    { stdio: "inherit" },
  );
  process.exit(child.status ?? 1);
}

const [owner, ...playwrightArguments] = process.argv.slice(2);
if (owner === undefined) {
  check();
} else {
  runTestsOf(owner, playwrightArguments);
}
