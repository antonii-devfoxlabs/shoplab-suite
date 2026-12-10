import { type Locator, type Page } from "@playwright/test";
import { expect } from "../api/expect.ts";

// Self-healing by rule (lesson 2.5.9): two ways to find an element again
// after a change to the page cut the locator a test was written with.
// Neither guesses: the same page and the same facts give the same answer.
// A heal is a proposed change, never a silent one (lesson 2.5.10).

// What a heal changed, for a person to accept or turn into a defect
export type Proposal = {
  // The locator the test was written with
  written: string;
  // The locator that found an element instead
  healed: string;
  // That element as the accessibility tree shows it
  element: string;
};

// Where a heal sends its proposal
export type Report = (proposal: Proposal) => void;

// The default: the test fails softly. It goes on with the healed element,
// so its later checks still run, but its verdict is red, and the red says
// what to change.
export const failSoftly: Report = (proposal) => {
  expect
    .soft(
      proposal.written,
      `Healed, not fixed. It found: ${proposal.element}`,
    )
    .toBe(proposal.healed);
};

async function propose(
  written: Locator,
  healed: Locator,
  report: Report,
): Promise<void> {
  report({
    written: written.toString(),
    healed: healed.toString(),
    element: await healed.ariaSnapshot(),
  });
}

// A fallback: several locators for one element, best first. The first one
// that finds exactly one element wins.
export async function firstThatFinds(
  locators: Locator[],
  report: Report = failSoftly,
): Promise<Locator> {
  // count() does not wait, so wait first until the page shows any of them
  const anyOfThem = locators.reduce((all, next) => all.or(next));
  await expect(anyOfThem.first()).toBeAttached();
  for (const locator of locators) {
    if ((await locator.count()) === 1) {
      if (locator !== locators[0]) {
        await propose(locators[0], locator, report);
      }
      return locator;
    }
  }
  throw new Error(
    `None of the ${locators.length} locators found exactly one element`,
  );
}

// The facts a healer remembers about an element, read on a green run
export type Fingerprint = {
  tag: string;
  type: string;
  words: string;
  testId: string;
  place: string;
};

// Runs in the browser: the facts of each element. It may use nothing from
// outside itself, because Playwright sends only its own code to the page.
const readFacts = (elements: Element[]): Fingerprint[] =>
  elements.map((element) => {
    const parents: string[] = [];
    let parent = element.parentElement;
    while (parent !== null && parent !== document.body) {
      parents.unshift(parent.tagName.toLowerCase());
      parent = parent.parentElement;
    }
    return {
      tag: element.tagName.toLowerCase(),
      type: element.getAttribute("type") ?? "",
      words: (element.textContent ?? "").trim(),
      testId: element.getAttribute("data-testid") ?? "",
      place: parents.join(" > "),
    };
  });

export async function fingerprintOf(locator: Locator): Promise<Fingerprint> {
  await expect(locator).toHaveCount(1);
  const [facts] = await locator.evaluateAll(readFacts);
  return facts;
}

// The names of the facts an element still shares with the one remembered
function keptFacts(remembered: Fingerprint, now: Fingerprint): string[] {
  const kept: string[] = [];
  if (now.tag === remembered.tag) kept.push("tag");
  if (now.type === remembered.type) kept.push("type");
  if (now.words === remembered.words) kept.push("words");
  if (now.testId === remembered.testId) kept.push("test id");
  if (now.place === remembered.place) kept.push("place");
  return kept;
}

// Multi-attribute matching: score every element on the page by the facts
// it kept. The best one wins if it kept more than half of the five, and
// no other element kept as many. It is found again by its own test id.
export async function bestMatch(
  page: Page,
  remembered: Fingerprint,
  report: Report = failSoftly,
): Promise<Locator> {
  const everyElement = await page.locator("body *").evaluateAll(readFacts);
  const scored = everyElement.map((now) => ({
    now,
    kept: keptFacts(remembered, now),
  }));
  const best = Math.max(...scored.map((element) => element.kept.length));
  if (best <= 2) {
    throw new Error(
      `No element kept 3 of the 5 facts; the best kept ${best}`,
    );
  }
  const winners = scored.filter((element) => element.kept.length === best);
  if (winners.length > 1) {
    throw new Error(
      `${winners.length} elements tie, each with ${best} of the 5 facts`,
    );
  }
  const [winner] = winners;
  if (winner.now.testId === "") {
    throw new Error("The best match has no test id to find it by");
  }
  const healed = page.getByTestId(winner.now.testId);
  if (winner.now.testId !== remembered.testId) {
    await propose(page.getByTestId(remembered.testId), healed, report);
  }
  return healed;
}
