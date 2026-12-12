import { readdirSync, readFileSync } from "node:fs";

// What each workflow's token may do, and what runs beside it (lesson
// 2.8.6, docs/pipeline.md). Three rules, read from the workflow files:
//
//   1. Every workflow says at its top what its token may do, so no
//      setting of the repository can give it more.
//   2. No workflow runs on pull_request_target: that event gives a pull
//      request from anyone the repository's secrets and a token that
//      can write.
//   3. A job whose token can write installs no packages: an install
//      runs code from every package, beside that token.
//
//   npm run permissions
//
// It reads the files line by line, as Prettier lays them out: a job is
// indented two spaces under jobs:, and its keys four.
const folder = ".github/workflows";

// writes is null when neither the job nor the workflow says: then the
// token gets whatever the repository's settings give it
type Job = { name: string; writes: string[] | null; installs: boolean };

// A line without its comment, so a comment that names a rule never
// counts as the rule
function code(line: string): string {
  return line.trimStart().startsWith("#") ? "" : line.replace(/\s+#.*$/, "");
}

// The permissions a block grants with write, from the line after its
// "permissions:" to the first line indented no deeper than it
function writesFrom(lines: string[], start: number, indent: number) {
  const writes: string[] = [];
  const opening = lines[start];
  if (opening.includes("write-all")) {
    writes.push("everything");
  }
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === "") {
      continue;
    }
    if (line.length - line.trimStart().length <= indent) {
      break;
    }
    const grant = /^\s*([\w-]+):\s*write$/.exec(line);
    if (grant) {
      writes.push(grant[1]);
    }
  }
  return writes;
}

function readWorkflow(file: string, problems: string[]): Job[] {
  const lines = readFileSync(`${folder}/${file}`, "utf8")
    // A checkout on Windows may end its lines with \r\n (lesson 2.4.8)
    .split(/\r?\n/)
    .map(code);
  const top = lines.findIndex((line) => line.startsWith("permissions:"));
  if (top === -1) {
    problems.push(
      `${file}: no permissions: at the top. Say what its token may do, ` +
        "so a repository setting cannot give it more.",
    );
  }
  if (lines.some((line) => /\bpull_request_target\b/.test(line))) {
    problems.push(
      `${file}: runs on pull_request_target, which gives anyone's pull ` +
        "request the secrets. Use pull_request.",
    );
  }
  const topWrites = top === -1 ? null : writesFrom(lines, top, 0);

  const jobs: Job[] = [];
  const firstJob = lines.indexOf("jobs:") + 1;
  for (let i = firstJob; i < lines.length; i++) {
    const start = /^ {2}([\w-]+):$/.exec(lines[i]);
    if (!start) {
      continue;
    }
    let end = i + 1;
    while (end < lines.length && !/^ {2}[\w-]+:$/.test(lines[end])) {
      end++;
    }
    const body = lines.slice(i + 1, end);
    const own = body.findIndex((line) => line.startsWith("    permissions:"));
    jobs.push({
      name: start[1],
      writes: own === -1 ? topWrites : writesFrom(body, own, 4),
      installs: body.some((line) => /\bnpm (ci|install)\b/.test(line)),
    });
  }
  for (const job of jobs) {
    if (job.writes && job.writes.length > 0 && job.installs) {
      problems.push(
        `${file}: job ${job.name} can write (${job.writes.join(", ")}) ` +
          "and installs packages. Move the install to a job that only " +
          "reads, or the writing to a job that installs nothing.",
      );
    }
  }
  return jobs;
}

const problems: string[] = [];
const files = readdirSync(folder).filter((file) => file.endsWith(".yml"));
let writers = 0;
let jobCount = 0;
for (const file of files.toSorted()) {
  for (const job of readWorkflow(file, problems)) {
    jobCount++;
    let can = "the repository's default";
    if (job.writes) {
      can =
        job.writes.length > 0 ? `writes ${job.writes.join(", ")}` : "reads";
    }
    if (job.writes && job.writes.length > 0) {
      writers++;
    }
    const installs = job.installs ? "installs packages" : "";
    console.log(
      `${file.padEnd(11)} ${job.name.padEnd(14)} ${can.padEnd(30)}${installs}`.trimEnd(),
    );
  }
}
console.log(
  `${jobCount} jobs in ${files.length} workflows, ${writers} of them can write`,
);
if (problems.length > 0) {
  console.error("");
  for (const problem of problems) {
    console.error(problem);
  }
  process.exit(1);
}
