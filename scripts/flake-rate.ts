import { readHistory, verdictsOf, type Verdict } from "./run-history.ts";

// Reads the runs in run-history/ and prints the run history: a column
// per run, a row per test that was red at least once, and the row of the
// whole run. Then how many tests are flaky (lesson 2.6.1).
//
//   npm run flake-rate
const runs = readHistory();
const versions = new Map<string, number>();
for (const run of runs) {
  versions.set(run.version, (versions.get(run.version) ?? 0) + 1);
}

if (runs.length === 0) {
  console.error("No runs in run-history/. Record some first:");
  console.error("npm run record-runs -- 10");
  process.exitCode = 1;
} else if (versions.size > 1) {
  // A test that one commit broke and the next fixed would look flaky
  console.error(
    `The history holds runs of ${versions.size} versions of the code:`,
  );
  for (const [version, count] of versions) {
    console.error(`  ${version}: ${count} runs`);
  }
  console.error("A flake rate compares runs of the same code only.");
  console.error("Record a new history: npm run record-runs -- 10");
  process.exitCode = 1;
} else {
  printHistory();
}

function printHistory() {
  const verdictsByRun = runs.map((run) => verdictsOf(run));
  const names = new Set(verdictsByRun.flatMap((run) => [...run.keys()]));

  // Each test's row: its verdict in every run, oldest first
  const rows = [...names].map((name) => {
    const cells = verdictsByRun.map((run) => run.get(name) ?? "skipped");
    const ran = cells.filter((cell) => cell !== "skipped").length;
    const red = cells.filter((cell) => cell === "failed").length;
    return { name, cells, ran, red };
  });

  const runRow = verdictsByRun.map((run): Verdict =>
    [...run.values()].includes("failed") ? "failed" : "passed",
  );
  const redRuns = runRow.filter((cell) => cell === "failed").length;
  const withRed = rows
    .filter((row) => row.red > 0)
    .toSorted((a, b) => b.red / b.ran - a.red / a.ran);
  const flaky = withRed.filter((row) => row.red < row.ran);
  const alwaysRed = withRed.filter((row) => row.red === row.ran);
  const alwaysGreen = rows.filter((row) => row.ran > 0 && row.red === 0);
  const neverRan = rows.filter((row) => row.ran === 0);

  console.log(`Run history: ${runs.length} runs of ${runs[0].version}`);
  console.log("✓ passed   ✘ failed   · skipped");
  console.log("");
  console.log(`${cellsOf(runRow)}  ${redRuns} of ${runs.length} runs red`);
  for (const row of withRed) {
    console.log(
      `${cellsOf(row.cells)}  ${row.red} of ${row.ran}  ${row.name}`,
    );
  }
  console.log("");
  console.log(`Flaky, red in some runs: ${flaky.length}`);
  console.log(`Red in every run, not flaky: ${alwaysRed.length}`);
  console.log(`Green in every run: ${alwaysGreen.length}`);
  console.log(`Skipped in every run: ${neverRan.length}`);
}

function cellsOf(cells: Verdict[]): string {
  const marks = { passed: "✓", failed: "✘", skipped: "·" };
  return cells.map((cell) => marks[cell]).join(" ");
}
