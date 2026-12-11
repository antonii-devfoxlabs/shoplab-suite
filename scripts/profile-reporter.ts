import type {
  FullResult,
  TestCase,
  TestResult,
  TestStep,
} from "@playwright/test/reporter";

// A reporter that answers "where did the time go?" after a run: the
// test time split into phases, the wall time split by worker, and the
// slowest tests (lesson 2.7.1), the worker processes the run started
// (lesson 2.7.2), and the fixtures and named steps setup spent its time
// on (lesson 2.7.5).
//
//   npm run profile                  the whole suite
//   npm run profile -- tests/api     one folder, file or --grep
type Phase =
  | "Setup"
  | "Browser launch"
  | "Navigation"
  | "Waiting"
  | "Requests"
  | "Actions"
  | "Test code";

const phases: Phase[] = [
  "Setup",
  "Browser launch",
  "Navigation",
  "Waiting",
  "Requests",
  "Actions",
  "Test code",
];

const navigations = ["Navigate", "Reload", "Go back", "Go forward"];
const requests = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"];

type Profiled = {
  name: string;
  worker: number;
  // The worker process: a new number each time Playwright starts one
  process: number;
  project: string;
  passed: boolean;
  start: number;
  duration: number;
  phases: Map<Phase, number>;
};

// One fixture, or one named step inside it: how long it took in all,
// and how many tests it ran for
type SetupPart = { milliseconds: number; times: number };

export default class ProfileReporter {
  private tests: Profiled[] = [];
  private setupParts = new Map<string, SetupPart>();

  onTestEnd(test: TestCase, result: TestResult) {
    if (result.status === "skipped") return;
    const time = new Map<Phase, number>();
    const add = (phase: Phase, milliseconds: number) =>
      time.set(phase, (time.get(phase) ?? 0) + milliseconds);

    if (test.location.file.endsWith(".setup.ts")) {
      // A setup project's test is setup as a whole: seed, sign in
      add("Setup", result.duration);
    } else {
      for (const step of result.steps) {
        if (step.category === "hook") {
          // Before Hooks and After Hooks: fixtures, beforeEach, clean-up.
          // The browser is a fixture too, started once per worker
          const launch = browserLaunch(step);
          add("Browser launch", launch);
          add("Setup", step.duration - launch);
          addSetupParts(step, this.setupParts);
        } else {
          addBody(step, add);
        }
      }
      // What no step took: the test's own code, between the steps
      const counted = sum([...time.values()]);
      add("Test code", Math.max(0, result.duration - counted));
    }
    this.tests.push({
      // The file's folder joined with / on every system, Windows too
      name: test.titlePath().slice(2).join(" › ").replaceAll("\\", "/"),
      worker: result.parallelIndex,
      process: result.workerIndex,
      project: test.parent.project()?.name ?? "",
      passed: result.status === "passed",
      start: result.startTime.getTime(),
      duration: result.duration,
      phases: time,
    });
  }

  onEnd(result: FullResult) {
    const wall = result.duration;
    const total = sum(this.tests.map((test) => test.duration));
    // The workers that ran a test: a small run starts fewer than allowed
    const lanes = this.tests.map((test) => test.worker + 1);
    const workers = Math.max(0, ...lanes);
    console.log(
      `\nProfile: ${this.tests.length} tests ran on ` +
        `${workers} worker${workers === 1 ? "" : "s"}, ` +
        `wall time ${seconds(wall)}`,
    );

    console.log(`\nWhere the test time goes (${seconds(total)} in all)`);
    for (const phase of phases) {
      const time = sum(this.tests.map((test) => test.phases.get(phase)));
      console.log(`  ${row(phase, time, total)}`);
    }

    console.log(`\nWhere the wall time goes (${seconds(wall)})`);
    for (let worker = 0; worker < workers; worker++) {
      const lane = this.tests.filter((test) => test.worker === worker);
      const busy = sum(lane.map((test) => test.duration));
      console.log(`  ${row(`Worker ${worker} busy`, busy, wall)}`);
    }
    // Moments when no worker ran a test: starting, and waiting for the
    // setup projects that every other test depends on
    const idle = wall - timeCovered(this.tests);
    console.log(`  ${row("No test running", idle, wall)}`);

    printProcesses(this.tests, workers);
    printSetupParts(this.setupParts);

    console.log("\nThe five slowest tests");
    const slowest = this.tests.toSorted((a, b) => b.duration - a.duration);
    for (const test of slowest.slice(0, 5)) {
      console.log(`  ${seconds(test.duration).padStart(6)}  ${test.name}`);
    }
  }

  // The report goes to the terminal, beside the other reporter's lines
  printsToStdio() {
    return true;
  }
}

// Each lane is one worker at a time. Playwright stops a worker process
// and starts a new one on its lane when the next test belongs to another
// project, after a failed test (lesson 2.7.2), or when the next test's
// file has other worker fixtures (lesson 2.7.5)
function printProcesses(tests: Profiled[], workers: number) {
  const started = { lane: 0, project: 0, fixtures: 0, failure: 0 };
  for (let worker = 0; worker < workers; worker++) {
    const lane = tests
      .filter((test) => test.worker === worker)
      .toSorted((a, b) => a.start - b.start);
    lane.forEach((test, index) => {
      const before = lane[index - 1];
      if (!before) started.lane++;
      else if (test.process === before.process) return;
      else if (!before.passed) started.failure++;
      else if (test.project !== before.project) started.project++;
      // Same project, yet a new process: the test's file imports a test
      // whose worker fixtures differ from the file before it
      else started.fixtures++;
    });
  }
  const all =
    started.lane + started.project + started.fixtures + started.failure;
  console.log(`\nWorker processes: ${all} started on ${workers} lanes`);
  console.log(`  A lane's first          ${started.lane}`);
  console.log(`  Another project         ${started.project}`);
  console.log(`  Other worker fixtures   ${started.fixtures}`);
  console.log(`  After a failed test     ${started.failure}`);
}

// Adds up each fixture a hook set up or tore down, and each named step
// inside one, such as "sign in to …" in the customer fixture
function addSetupParts(hook: TestStep, parts: Map<string, SetupPart>) {
  // A fixture shows up before the test and again after it: count the
  // time of both, and the test once
  const before = hook.title === "Before Hooks";
  const count = (name: string, milliseconds: number) => {
    const part = parts.get(name) ?? { milliseconds: 0, times: 0 };
    parts.set(name, {
      milliseconds: part.milliseconds + milliseconds,
      times: part.times + (before ? 1 : 0),
    });
  };
  const walk = (step: TestStep, fixture: string | undefined) => {
    if (step.category === "fixture") {
      const name = step.title.replace(/^Fixture "(.*)"$/, "$1");
      count(name, step.duration);
      for (const inner of step.steps) walk(inner, name);
    } else if (step.category === "test.step" && fixture) {
      // A step's title can name an account: keep the words before it
      const title = step.title.replace(/ \S+@\S+$/, " …");
      count(`${fixture} › ${title}`, step.duration);
    } else {
      for (const inner of step.steps) walk(inner, fixture);
    }
  };
  walk(hook, undefined);
}

// The six parts of setup that took longest, each with how many tests
// it ran for
function printSetupParts(parts: Map<string, SetupPart>) {
  console.log("\nWhere the setup goes: the six longest parts");
  const longest = [...parts.entries()]
    .toSorted(([, a], [, b]) => b.milliseconds - a.milliseconds)
    .slice(0, 6);
  for (const [name, part] of longest) {
    const time = seconds(part.milliseconds).padStart(6);
    const times = `${part.times}×`.padStart(4);
    console.log(`  ${time} ${times}  ${name}`);
  }
}

// The time of the browser fixture, wherever a hook started it
function browserLaunch(step: TestStep): number {
  if (step.title === 'Fixture "browser"') return step.duration;
  return sum(step.steps.map((inner) => browserLaunch(inner)));
}

// One step of the test's body, and the phase its time belongs to
function addBody(
  step: TestStep,
  add: (phase: Phase, milliseconds: number) => void,
) {
  if (step.category === "test.step") {
    // A named step holds others: count what it holds
    for (const inner of step.steps) addBody(inner, add);
  } else if (step.category === "expect") {
    add("Waiting", step.duration);
  } else if (step.category === "pw:api") {
    if (navigations.includes(step.title)) {
      add("Navigation", step.duration);
    } else if (step.title.startsWith("Wait for")) {
      add("Waiting", step.duration);
    } else if (requests.includes(step.title)) {
      add("Requests", step.duration);
    } else {
      add("Actions", step.duration);
    }
  }
}

// How long at least one test was running, overlaps counted once
function timeCovered(tests: Profiled[]) {
  const byStart = tests.toSorted((a, b) => a.start - b.start);
  let covered = 0;
  let coveredUntil = 0;
  for (const test of byStart) {
    const end = test.start + test.duration;
    if (end <= coveredUntil) continue;
    covered += end - Math.max(test.start, coveredUntil);
    coveredUntil = end;
  }
  return covered;
}

function sum(values: (number | undefined)[]) {
  return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}

function seconds(milliseconds: number) {
  return `${(milliseconds / 1000).toFixed(1)} s`;
}

// A line of a table: the label, the time, its share, and a bar of it
function row(label: string, milliseconds: number, of: number) {
  const share = of > 0 ? milliseconds / of : 0;
  const bar = "█".repeat(Math.round(share * 20));
  const time = seconds(milliseconds).padStart(7);
  const percent = `${Math.round(share * 100)}%`.padStart(4);
  return `${label.padEnd(16)}${time} ${percent}  ${bar}`;
}
