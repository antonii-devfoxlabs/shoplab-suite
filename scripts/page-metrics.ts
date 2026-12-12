import { readFileSync } from "node:fs";
import type { JSONReport, JSONReportSuite } from "@playwright/test/reporter";

// Reads the last run's results and prints what the performance tests
// measured: for each test and measure, the median of its runs and the
// spread from the fastest to the slowest. Run the tests several times
// first, so there is a spread to read (lesson 2.9.6).
//
//   npx playwright test --project=performance --repeat-each=10
//   npm run page-metrics
const file = process.argv[2] ?? "test-results/results.json";
const report = JSON.parse(readFileSync(file, "utf8")) as JSONReport;

// Every value each measure took, by test title
const measured = new Map<string, Map<string, number[]>>();
const names: Record<string, string> = {
  timeToFirstByte: "time to first byte",
  firstContentfulPaint: "first contentful paint",
  largestContentfulPaint: "largest contentful paint",
  layoutShift: "layout shift",
};

function add(title: string, measure: string, value: number) {
  const measures = measured.get(title) ?? new Map<string, number[]>();
  measures.set(measure, [...(measures.get(measure) ?? []), value]);
  measured.set(title, measures);
}

function walk(suite: JSONReportSuite) {
  for (const spec of suite.specs) {
    for (const test of spec.tests) {
      for (const result of test.results) {
        for (const attachment of result.attachments) {
          if (attachment.body === undefined) {
            continue;
          }
          const text = Buffer.from(attachment.body, "base64").toString();
          if (attachment.name === "page metrics") {
            const metrics = JSON.parse(text) as Record<string, number>;
            for (const [key, value] of Object.entries(metrics)) {
              add(spec.title, names[key] ?? key, value);
            }
          } else if (attachment.name === "interaction latency") {
            add(spec.title, "interaction latency", Number.parseInt(text));
          }
        }
      }
    }
  }
  for (const child of suite.suites ?? []) {
    walk(child);
  }
}
report.suites.forEach(walk);

if (measured.size === 0) {
  console.error(`No page metrics in ${file}. Run the performance tests:`);
  console.error("npx playwright test --project=performance");
  process.exitCode = 1;
}

// The middle value of a sorted copy; between the two middle ones when
// the count is even
function median(values: number[]) {
  const sorted = values.toSorted((one, other) => one - other);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

const show = (measure: string, value: number) =>
  measure === "layout shift" ? value.toFixed(3) : `${Math.round(value)} ms`;

for (const [title, measures] of measured) {
  const runs = [...measures.values()][0].length;
  console.log(`\n${title}, ${runs} ${runs === 1 ? "run" : "runs"}`);
  console.log(`  ${"".padEnd(26)}${"median".padStart(9)}   spread`);
  for (const [measure, values] of measures) {
    const fastest = Math.min(...values);
    const slowest = Math.max(...values);
    console.log(
      `  ${measure.padEnd(26)}${show(measure, median(values)).padStart(9)}` +
        `   ${show(measure, fastest)} to ${show(measure, slowest)}`,
    );
  }
}
