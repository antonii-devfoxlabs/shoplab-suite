// What one run of a workflow costs in minutes (lesson 2.7.8). GitHub
// bills every job on its own, from its start to its end, rounded up to
// the next whole minute; a skipped job bills nothing. Give the
// repository and the run's number, the last part of the run's address:
//
//   npm run minutes -- antonii-devfoxlabs/shoplab-suite 48843605514
//
// It reads GitHub's public API without a token, so it reads public
// repositories, 60 requests an hour from one address (GitHub's limit on
// 11 December 2026; it may change). A private repository's usage is on
// GitHub's billing page instead. A re-run bills again, so every attempt
// of the run is listed.

type Step = {
  name: string;
  started_at: string | null;
  completed_at: string | null;
};

type Job = {
  name: string;
  run_attempt: number;
  conclusion: string | null;
  started_at: string | null;
  completed_at: string | null;
  steps?: Step[];
};

function secondsBetween(start: string | null, end: string | null) {
  if (start === null || end === null) {
    return 0;
  }
  return (Date.parse(end) - Date.parse(start)) / 1000;
}

// GitHub rounds each job up on its own, so three jobs of 10 seconds
// bill 3 minutes, not 1
function billedMinutes(jobSeconds: number[]) {
  let minutes = 0;
  for (const seconds of jobSeconds) {
    minutes += Math.ceil(seconds / 60);
  }
  return minutes;
}

// The suite's workflows name every step that runs tests "Run …"
function testSeconds(job: Job) {
  let seconds = 0;
  for (const step of job.steps ?? []) {
    if (step.name.startsWith("Run ")) {
      seconds += secondsBetween(step.started_at, step.completed_at);
    }
  }
  return seconds;
}

function minutesAndSeconds(seconds: number) {
  const whole = Math.round(seconds);
  if (whole < 60) {
    return `${whole} s`;
  }
  return `${Math.floor(whole / 60)} min ${whole % 60} s`;
}

const [repository, run] = process.argv.slice(2);
if (repository === undefined || run === undefined) {
  console.error("Usage: npm run minutes -- <owner>/<repository> <run>");
  process.exit(1);
}

const address =
  `https://api.github.com/repos/${repository}` +
  `/actions/runs/${run}/jobs?per_page=100&filter=all`;
const answer = await fetch(address);
const requestsLeft = answer.headers.get("x-ratelimit-remaining");
if (
  (answer.status === 403 || answer.status === 429) &&
  requestsLeft === "0"
) {
  const reset = Number(answer.headers.get("x-ratelimit-reset")) * 1000;
  console.error(
    "This hour's requests without a token are used up. " +
      `They reset at ${new Date(reset).toLocaleTimeString()}.`,
  );
  process.exit(1);
}
if (!answer.ok) {
  console.error(`GitHub answered ${answer.status} for ${address}`);
  process.exit(1);
}
const { jobs } = (await answer.json()) as { jobs: Job[] };
const reRun = jobs.some((job) => job.run_attempt > 1);

const rows: string[][] = [["Job", "Time", "Tests", "Billed"]];
const jobSeconds: number[] = [];
let allTests = 0;
for (const job of jobs) {
  const name = reRun ? `${job.name} (attempt ${job.run_attempt})` : job.name;
  const seconds = secondsBetween(job.started_at, job.completed_at);
  if (job.conclusion === "skipped" || seconds <= 0) {
    rows.push([name, "skipped", "", "0 min"]);
    continue;
  }
  jobSeconds.push(seconds);
  allTests += testSeconds(job);
  rows.push([
    name,
    minutesAndSeconds(seconds),
    minutesAndSeconds(testSeconds(job)),
    `${billedMinutes([seconds])} min`,
  ]);
}

const widths = rows[0].map((_, column) =>
  Math.max(...rows.map((row) => row[column].length)),
);
console.log(`Run ${run} of ${repository}`);
for (const row of rows) {
  console.log(
    row
      .map((cell, column) => cell.padEnd(widths[column]))
      .join("  ")
      .trimEnd(),
  );
}
const allSeconds = jobSeconds.reduce((sum, seconds) => sum + seconds, 0);
console.log(
  `In all: ${minutesAndSeconds(allSeconds)} of jobs, ` +
    `${minutesAndSeconds(allTests)} of tests, ` +
    `${billedMinutes(jobSeconds)} billed minutes`,
);
