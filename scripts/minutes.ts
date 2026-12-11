// What one run of a workflow costs in minutes (lesson 2.7.8). GitHub
// bills every job on its own, from its start to its end, rounded up to
// the next whole minute; a skipped job bills nothing. Give the
// repository and the run's number, the last part of the run's address:
//
//   npm run minutes -- antonii-devfoxlabs/shoplab-suite 48843605514
//
// It reads GitHub's public API without a token, so it reads public
// repositories, about 60 times an hour. A private repository's usage is
// on GitHub's billing page instead.

type Step = {
  name: string;
  started_at: string | null;
  completed_at: string | null;
};

type Job = {
  name: string;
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
  `/actions/runs/${run}/jobs?per_page=100`;
const answer = await fetch(address);
if (!answer.ok) {
  console.error(`GitHub answered ${answer.status} for ${address}`);
  process.exit(1);
}
const { jobs } = (await answer.json()) as { jobs: Job[] };

const rows: string[][] = [["Job", "Time", "Tests", "Billed"]];
const jobSeconds: number[] = [];
let allTests = 0;
for (const job of jobs) {
  const seconds = secondsBetween(job.started_at, job.completed_at);
  if (job.conclusion === "skipped" || seconds <= 0) {
    rows.push([job.name, "skipped", "", "0 min"]);
    continue;
  }
  jobSeconds.push(seconds);
  allTests += testSeconds(job);
  rows.push([
    job.name,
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
