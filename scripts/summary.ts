import { isRed, readResults, type JobResult } from "./results.ts";

// One page for people, on the run's Summary page (lesson 2.8.4): did the
// run pass, which tests were not green and why, and which artifact holds
// each job's report. Give the results folder and each test job's
// outcome. The report job writes what this prints to GitHub's job
// summary:
//
//   npm run --silent summary -- results test=success services=failure
const [folder, ...outcomes] = process.argv.slice(2);
if (folder === undefined || outcomes.length === 0) {
  console.error("Give the results folder and each job's outcome:");
  console.error("npm run summary -- results test=success services=success");
  process.exit(1);
}

// The artifact each job keeps its HTML report in (tests.yml)
const reportOf: Record<string, string> = {
  test: "playwright-report",
  services: "services-report",
  visual: "visual-report",
  browsers: "browsers-report",
};

// Jobs that run no Playwright tests, so they never have results: their
// verdict and its reasons are in their log
const logOnly: Record<string, string> = {
  load: "k6 load test: its thresholds are in its log",
  security: "npm audit and gitleaks: their findings are in its log",
};

const jobs = readResults(folder, outcomes);
console.log(`## The tests: ${isRed(jobs) ? "red" : "green"}`);
console.log("");
console.log("| Job | Outcome | Passed | Failed | Flaky | Skipped | Took |");
console.log("| --- | --- | ---: | ---: | ---: | ---: | ---: |");
for (const job of jobs) {
  console.log(rowOf(job));
}

const notGreen = jobs.flatMap((job) =>
  job.notGreen.map((test) => ({ job: job.job, ...test })),
);
if (notGreen.length > 0) {
  console.log("");
  console.log("### Not green");
  console.log("");
  for (const test of notGreen) {
    // The name without its file: the place in the code says the file
    const title = test.name.split(" › ").slice(1).join(" › ");
    console.log(`- **${test.verdict}** in ${test.job}: ${title}`);
    console.log(`  \`${test.where}\` ${test.error}`);
  }
}

console.log("");
const reports = jobs
  .filter((job) => job.counts !== undefined && reportOf[job.job])
  .map((job) => `\`${reportOf[job.job]}\` (${job.job})`);
if (reports.length > 0) {
  console.log(
    `Each job's whole report is an artifact of this run: ` +
      `${reports.join(", ")}. Open it with npx playwright show-report.`,
  );
}

function rowOf(job: JobResult): string {
  if (job.counts === undefined) {
    const why =
      job.outcome === "skipped"
        ? "did not run in this stage"
        : (logOnly[job.job] ??
          "no results: it ended before its tests, so read its log");
    return `| ${job.job} | ${job.outcome} | ${why} | | | | |`;
  }
  const { passed, failed, flaky, skipped, seconds } = job.counts;
  return (
    `| ${job.job} | ${job.outcome} | ${passed} | ${failed} | ${flaky} ` +
    `| ${skipped} | ${seconds} s |`
  );
}
