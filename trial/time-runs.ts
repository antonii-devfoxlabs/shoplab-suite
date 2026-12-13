import { spawnSync } from "node:child_process";

// Times one command several times, on one stopwatch for every tool, and
// prints each run, the median and the spread (lesson 2.10.6). A first
// run warms up the shop and the browser and is not counted, so both
// tools start warm
const [runsText, ...command] = process.argv.slice(2);
const runs = Number(runsText);
if (!Number.isInteger(runs) || runs < 1 || command.length === 0) {
  console.error("Usage: npm run time-runs -- <runs> <command> ...");
  process.exit(2);
}

function timeOneRun(): number {
  const start = performance.now();
  const result = spawnSync(command[0], command.slice(1), {
    stdio: "ignore",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    console.error(`A run failed (exit code ${result.status}): no time`);
    process.exit(1);
  }
  return (performance.now() - start) / 1000;
}

timeOneRun();
const seconds = Array.from({ length: runs }, timeOneRun);
const sorted = seconds.toSorted((first, second) => first - second);
const shown = (value: number) => `${value.toFixed(1)} s`;
console.log(`runs:   ${seconds.map(shown).join(", ")}`);
console.log(`median: ${shown(sorted[Math.floor(runs / 2)])}`);
console.log(`spread: ${shown(sorted[0])} to ${shown(sorted[runs - 1])}`);
