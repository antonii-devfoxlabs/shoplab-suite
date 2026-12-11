import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { githubRun } from "../config/github.ts";
import { onDuty, ownerOf, triageBy } from "../config/triage.ts";
import {
  historyFolder,
  parseHistory,
  runsOf,
  type HistoryEntry,
} from "./history.ts";

// Tells people when main changes colour (lesson 2.8.4). The notice is an
// issue of this repository: it opens when main turns red, gets a comment
// when other tests turn red, and closes when main is green again. Every
// other run sends nothing. Everyone who watches the repository gets the
// issue and its comments. Each red names who triages it, by when, and
// the owner of each test (lesson 2.8.5, docs/triage.md).
//
//   npm run notify                          after the history step
//   npm run notify -- --replay upstream/history
//
// --replay reads a history branch and prints what each run would have
// sent, without sending anything.

export type Action = "open" | "comment" | "close" | "nothing";

// The whole rule. A notice says that something changed: main turned
// red, other tests turned red, or main turned green again
export function decide(
  runIsRed: boolean,
  noticeIsOpen: boolean,
  sameTestsAsBefore: boolean,
): Action {
  if (runIsRed && !noticeIsOpen) {
    return "open";
  }
  if (runIsRed && !sameTestsAsBefore) {
    return "comment";
  }
  if (!runIsRed && noticeIsOpen) {
    return "close";
  }
  return "nothing";
}

const noticeTitle = (branch: string) => `${branch} is red`;

function namesOf(entry: HistoryEntry | undefined): string {
  return (entry?.notGreen ?? [])
    .map((test) => test.name)
    .toSorted()
    .join("\n");
}

function listOf(entry: HistoryEntry): string {
  if (entry.notGreen.length === 0) {
    return "No test was red: a job ended before its tests. Read its log.";
  }
  return entry.notGreen
    .map(
      (test) =>
        `- ${test.verdict}: ${test.name} (owner: ${ownerOf(test.name)})`,
    )
    .join("\n");
}

// The person on duty when the red is due, and when that is
export function triageOf(entry: HistoryEntry) {
  const due = triageBy(new Date(entry.finishedAt));
  return {
    who: onDuty(due),
    by: `${due.toISOString().slice(0, 16).replace("T", " ")} UTC`,
  };
}

function triageLine(entry: HistoryEntry): string {
  const { who, by } = triageOf(entry);
  return (
    `Triage: ${who}, on duty, by ${by}. Write the kind, the owner and ` +
    "the date here (docs/triage.md)."
  );
}

function messageOf(action: Action, entry: HistoryEntry): string {
  const run = `The ${entry.stage} run of ${entry.commit}: ${entry.url}`;
  if (action === "open") {
    return [
      `${run}\n`,
      `${triageLine(entry)}\n`,
      `Not green:\n${listOf(entry)}\n`,
      "The run's Summary page names each test's error and the report " +
        "that holds its trace. This issue closes itself when a run of " +
        `${entry.branch} is green again.`,
    ].join("\n");
  }
  if (action === "comment") {
    return (
      `Still red, with other tests. ${run}\n\n${triageLine(entry)}\n\n` +
      listOf(entry)
    );
  }
  return (
    `Green again. ${run}\n\nGreen is not triaged: a red that has no ` +
    "kind, owner and date above still gets them (docs/triage.md)."
  );
}

// The open notice, if any: an open issue with the notice's title
async function openNotice(branch: string): Promise<number | undefined> {
  const issues = (await callGitHub(
    "GET",
    "issues?state=open&creator=github-actions%5Bbot%5D&per_page=100",
  )) as { number: number; title: string; pull_request?: unknown }[];
  return issues.find(
    (issue) =>
      issue.title === noticeTitle(branch) && issue.pull_request === undefined,
  )?.number;
}

async function callGitHub(method: string, path: string, body?: object) {
  const answer = await fetch(
    `${githubRun.api}/repos/${githubRun.repository}/${path}`,
    {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${githubRun.token}`,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
  );
  if (!answer.ok) {
    throw new Error(
      `GitHub answered ${answer.status} to ${method} ${path}: ` +
        (await answer.text()),
    );
  }
  return (await answer.json()) as unknown;
}

async function send(entry: HistoryEntry, previous?: HistoryEntry) {
  const notice = await openNotice(entry.branch);
  const action = decide(
    entry.red,
    notice !== undefined,
    namesOf(entry) === namesOf(previous),
  );
  if (action === "open") {
    const issue = (await callGitHub("POST", "issues", {
      title: noticeTitle(entry.branch),
      body: messageOf(action, entry),
    })) as { html_url: string };
    console.log(`Opened a notice: ${issue.html_url}`);
  } else if (action === "comment" || action === "close") {
    await callGitHub("POST", `issues/${notice}/comments`, {
      body: messageOf(action, entry),
    });
    if (action === "close") {
      await callGitHub("PATCH", `issues/${notice}`, { state: "closed" });
    }
    console.log(
      `${action === "close" ? "Closed" : "Commented on"} #${notice}`,
    );
  } else {
    console.log(`Nothing to tell: ${entry.branch} did not change colour`);
  }
}

function replay(entries: HistoryEntry[], ref: string) {
  console.log(`${runsOf(entries.length)} on ${ref}, oldest first:`);
  let noticeIsOpen = false;
  let messages = 0;
  entries.forEach((entry, index) => {
    const action = decide(
      entry.red,
      noticeIsOpen,
      namesOf(entry) === namesOf(entries[index - 1]),
    );
    if (action === "nothing") {
      return;
    }
    messages += 1;
    noticeIsOpen = action === "open" || action === "comment";
    const when = entry.finishedAt.slice(0, 16).replace("T", " ");
    const what = {
      open: `open "${noticeTitle(entry.branch)}"`,
      comment: "comment: other tests are red",
      close: "close: green again",
    }[action];
    const tests = entry.red ? `, ${entry.notGreen.length} not green` : "";
    const { who, by } = triageOf(entry);
    const triage = entry.red ? `; ${who} by ${by.slice(5, 16)}` : "";
    console.log(
      `${when}  ${entry.stage.padEnd(5)}  ${entry.commit}  ${what}` +
        `${tests}${triage}`,
    );
  });
  const plural = messages === 1 ? "" : "s";
  console.log(`${messages} message${plural} for ${runsOf(entries.length)}`);
}

const [first, second] = process.argv.slice(2);
if (first === "--replay") {
  const ref = second ?? "origin/history";
  const text = execFileSync("git", ["show", `${ref}:runs.jsonl`], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  replay(parseHistory(text), ref);
} else {
  if (githubRun.token === "" || githubRun.runId === "") {
    console.error("Only the report job sends notices. To see what a");
    console.error("history would have sent: npm run notify -- --replay");
    process.exit(1);
  }
  const entries = parseHistory(
    readFileSync(`${historyFolder}/runs.jsonl`, "utf8"),
  );
  const index = entries.findIndex(
    (entry) =>
      entry.run === githubRun.runId &&
      (entry.attempt ?? 1) === githubRun.attempt,
  );
  if (index === -1) {
    throw new Error(`Run ${githubRun.runId} is not in the history yet`);
  }
  await send(entries[index], entries[index - 1]);
}
