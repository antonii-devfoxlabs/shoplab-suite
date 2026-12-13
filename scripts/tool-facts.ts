// Desk facts about test tools, from the npm registry (lesson 2.10.1):
// each package's licence, its latest stable release, how many stable
// releases it had in the last 12 months, and whether its makers
// deprecated it. They answer the licence and lifetime gates of
// docs/tool-choice.md before anyone spends a day on a trial:
//
//   npm run tool-facts -- @playwright/test selenium-webdriver
//
// It reads the public registry without a token. The registry changes
// with every release, so a run next month prints other numbers.
//
// A package is not always the tool of the same name: the `k6` package
// is a placeholder, and k6 itself ships as a program (lesson 2.10.3).
// So each tool's first line says what the registry says the package
// is. Read it before the gates.

// docs/tool-choice.md, "Gates"
const allowedLicences = [
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "MPL-2.0",
];
const monthsAllowedWithoutRelease = 12;

type Version = { license?: string; deprecated?: string };

type RegistryPackage = {
  description?: string;
  "dist-tags": { latest: string };
  time: Record<string, string>;
  versions: Record<string, Version>;
};

// A version with a dash, such as 1.67.0-alpha-2026-12-12, is a
// preview. A suite pins stable releases, so only those count as signs
// of life
function isStable(version: string) {
  return !version.includes("-");
}

function day(moment: string) {
  return moment.slice(0, 10);
}

const names = process.argv.slice(2);
if (names.length === 0) {
  console.error("Usage: npm run tool-facts -- <package> [<package> ...]");
  process.exit(1);
}

const since = new Date();
since.setMonth(since.getMonth() - monthsAllowedWithoutRelease);

const outAtTheGates: string[] = [];
for (const name of names) {
  const answer = await fetch(`https://registry.npmjs.org/${name}`);
  if (answer.status === 404) {
    console.log(`${name}\n  ✗ not in the npm registry\n`);
    outAtTheGates.push(name);
    continue;
  }
  if (!answer.ok) {
    throw new Error(`The registry answered ${answer.status} for ${name}`);
  }
  const registryPackage = (await answer.json()) as RegistryPackage;

  const latest = registryPackage["dist-tags"].latest;
  const { license = "none given", deprecated } =
    registryPackage.versions[latest];
  const releasedLastYear = Object.keys(registryPackage.versions).filter(
    (version) =>
      isStable(version) && new Date(registryPackage.time[version]) >= since,
  );

  const licenceAllowed = allowedLicences.includes(license);
  const alive = releasedLastYear.length > 0;
  const lines = [
    `what it is: ${registryPackage.description ?? "no description"}`,
    `${licenceAllowed ? "✓" : "✗"} licence: ${license}`,
    `${alive ? "✓" : "✗"} releases: ${latest} on ` +
      `${day(registryPackage.time[latest])}, ` +
      `${releasedLastYear.length} in the last 12 months`,
    deprecated === undefined
      ? "✓ not deprecated"
      : `✗ deprecated: ${deprecated}`,
  ];
  console.log(`${name}\n${lines.map((line) => `  ${line}`).join("\n")}\n`);

  if (!licenceAllowed || !alive || deprecated !== undefined) {
    outAtTheGates.push(name);
  }
}

if (outAtTheGates.length > 0) {
  console.log(`Out at the gates: ${outAtTheGates.join(", ")}`);
  process.exit(1);
}
console.log("Every tool passes the licence and lifetime gates");
