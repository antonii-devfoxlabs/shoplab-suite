import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { githubRun } from "../config/github.ts";
import { ownerOf } from "../config/triage.ts";
import { isRed, readResults, type JobResult } from "./results.ts";

// The pipeline's run history (lesson 2.8.4): one line for every run of
// the merge and night stages, kept on the branch "history" of this
// repository, with a page people can read, README.md. Artifacts are
// deleted after 30 days; the branch keeps every run. The report job
// adds each run:
//
//   npm run history -- add results test=success services=success
export const historyFolder = "history";
const historyBranch = "history";

// One run, as the history keeps it. Each test job's counts are added
// up; a test of the services job is named "services: <test>"
export type HistoryEntry = {
  run: string;
  // Re-run failed jobs tries the same run again (lesson 2.8.5). Each
  // attempt gets its own line, so a red that passed on its second try
  // stays in the history. Lines from before 2.8.5 have no attempt: 1
  attempt?: number;
  url: string;
  branch: string;
  stage: "merge" | "night";
  commit: string;
  finishedAt: string;
  red: boolean;
  counts: {
    passed: number;
    failed: number;
    flaky: number;
    skipped: number;
    // The slowest test job's tests, in seconds: the jobs run side by
    // side, so the run waits for the slowest
    seconds: number;
  };
  notGreen: { name: string; verdict: "failed" | "flaky" }[];
};

// Every run in a history file, oldest first
export function parseHistory(text: string): HistoryEntry[] {
  return text
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line) as HistoryEntry)
    .toSorted((a, b) => a.finishedAt.localeCompare(b.finishedAt));
}

export function entryOf(jobs: JobResult[]): HistoryEntry {
  const counted = jobs.flatMap((job) => (job.counts ? [job.counts] : []));
  const sum = (pick: (counts: (typeof counted)[number]) => number) =>
    counted.reduce((total, counts) => total + pick(counts), 0);
  return {
    run: githubRun.runId,
    attempt: githubRun.attempt,
    url:
      `${githubRun.server}/${githubRun.repository}` +
      `/actions/runs/${githubRun.runId}`,
    branch: githubRun.branch,
    stage: githubRun.event === "schedule" ? "night" : "merge",
    commit: githubRun.commit.slice(0, 7),
    finishedAt: new Date().toISOString(),
    red: isRed(jobs),
    counts: {
      passed: sum((counts) => counts.passed),
      failed: sum((counts) => counts.failed),
      flaky: sum((counts) => counts.flaky),
      skipped: sum((counts) => counts.skipped),
      seconds: Math.max(0, ...counted.map((counts) => counts.seconds)),
    },
    notGreen: jobs.flatMap((job) =>
      job.notGreen.map((test) => ({
        name: job.job === "test" ? test.name : `${job.job}: ${test.name}`,
        verdict: test.verdict,
      })),
    ),
  };
}

// The page GitHub shows on the history branch: the newest runs, and the
// tests that were not green in them
export function pageOf(entries: HistoryEntry[]): string {
  const newest = entries.toReversed().slice(0, 30);
  const branch = newest[0]?.branch ?? "main";
  const lines = [
    `# The run history of ${branch}`,
    "",
    "Every run of the merge and night stages, newest first. The report",
    "job adds a line to runs.jsonl after each run (docs/pipeline.md).",
    "",
    "| Finished (UTC) | Stage | Commit | Verdict | Passed | Failed " +
      "| Flaky | Skipped | Tests took |",
    "| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |",
  ];
  for (const entry of newest) {
    const { passed, failed, flaky, skipped, seconds } = entry.counts;
    const when = entry.finishedAt.slice(0, 16).replace("T", " ");
    const attempt =
      (entry.attempt ?? 1) > 1 ? `, attempt ${entry.attempt}` : "";
    lines.push(
      `| [${when}](${entry.url}) | ${entry.stage} | ${entry.commit}${attempt} ` +
        `| ${entry.red ? "red" : "green"} | ${passed} | ${failed} ` +
        `| ${flaky} | ${skipped} | ${seconds} s |`,
    );
  }

  const names = new Set(
    newest.flatMap((entry) => entry.notGreen.map((test) => test.name)),
  );
  lines.push("", "## Tests that were not green", "");
  if (names.size === 0) {
    lines.push(`None in the last ${newest.length} runs.`);
  } else {
    lines.push(
      `The last ${newest.length} runs, newest on the left. ● failed or ` +
        "flaky; ○ passed, skipped or did not run. The person on triage " +
        "duty reads this every Monday (docs/triage.md).",
      "",
      "| Test | Owner | Runs | Not green |",
      "| --- | --- | --- | ---: |",
    );
    for (const name of names) {
      const cells = newest.map((entry) =>
        entry.notGreen.some((test) => test.name === name) ? "●" : "○",
      );
      const count = cells.filter((cell) => cell === "●").length;
      lines.push(
        `| ${name} | ${ownerOf(name)} | ${cells.join("")} ` +
          `| ${count} of ${newest.length} |`,
      );
    }
  }
  return `${lines.join("\n")}\n`;
}

function git(...gitArguments: string[]): string {
  return execFileSync("git", gitArguments, { encoding: "utf8" }).trim();
}

// A git command that may fail, quietly: a missing branch is expected
function tryGit(...gitArguments: string[]): boolean {
  try {
    execFileSync("git", gitArguments, { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

// The history branch, checked out in history/. The first run of a
// repository finds no branch, and starts one with no files
function checkOutHistory() {
  const remoteRef = `refs/remotes/origin/${historyBranch}`;
  if (
    tryGit("fetch", "origin", `+refs/heads/${historyBranch}:${remoteRef}`)
  ) {
    if (existsSync(historyFolder)) {
      git("-C", historyFolder, "reset", "--hard", `origin/${historyBranch}`);
    } else {
      git(
        "worktree",
        "add",
        "-B",
        historyBranch,
        historyFolder,
        `origin/${historyBranch}`,
      );
    }
  } else if (!existsSync(historyFolder)) {
    git("worktree", "add", "--orphan", "-b", historyBranch, historyFolder);
  }
}

function add(jobs: JobResult[]) {
  const entry = entryOf(jobs);
  // Two runs can finish at the same time. If the other one pushes
  // first, ours is refused: start again from its history, three times
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    checkOutHistory();
    const file = `${historyFolder}/runs.jsonl`;
    appendFileSync(file, `${JSON.stringify(entry)}\n`);
    const entries = parseHistory(readFileSync(file, "utf8"));
    writeFileSync(`${historyFolder}/README.md`, pageOf(entries));
    git("-C", historyFolder, "add", "runs.jsonl", "README.md");
    git(
      "-C",
      historyFolder,
      "-c",
      "user.name=github-actions[bot]",
      "-c",
      "user.email=41898282+github-actions[bot]@users.noreply.github.com",
      "commit",
      "--quiet",
      "-m",
      `Add run ${entry.run}, attempt ${entry.attempt}: ${entry.stage}, ` +
        (entry.red ? "red" : "green"),
    );
    if (tryGit("-C", historyFolder, "push", "origin", historyBranch)) {
      const again =
        (entry.attempt ?? 1) > 1 ? `, attempt ${entry.attempt},` : "";
      console.log(
        `Added run ${entry.run}${again} (${entry.red ? "red" : "green"}) ` +
          "to the " +
          `history: ${runsOf(entries.length)} on the branch ${historyBranch}`,
      );
      return;
    }
    console.log(`The push was refused, attempt ${attempt} of 3`);
  }
  throw new Error("Could not push the history branch three times");
}

// Only when run as a script: scripts/notify.ts imports this file too
if (import.meta.main) {
  const [command, folder, ...outcomes] = process.argv.slice(2);
  if (command !== "add" || folder === undefined || outcomes.length === 0) {
    console.error("Give the results folder and each job's outcome:");
    console.error("npm run history -- add results test=success");
    process.exit(1);
  }
  add(readResults(folder, outcomes));
}

// "1 run", "121 runs"
export function runsOf(count: number): string {
  return `${count} run${count === 1 ? "" : "s"}`;
}
