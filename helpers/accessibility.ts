import { test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The rules behind WCAG 2.0, 2.1 and 2.2 at levels A and AA, the level
// laws and contracts usually ask for (lesson 2.9.3). axe has more rules,
// best practices with no WCAG criterion behind them: the suite leaves
// them out, so a red always names a criterion
const wcagAAndAA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// Scans the page as it is now, and returns one line per element that
// breaks a rule: "<rule>: <element>". The scan reads only what is on the
// page at that moment, so wait for the page first. What each rule found,
// with axe's own words, goes into the report as an attachment
export async function accessibilityFindings(page: Page) {
  const scan = await new AxeBuilder({ page }).withTags(wcagAAndAA).analyze();

  const findings: string[] = [];
  const details: string[] = [];
  for (const violation of scan.violations) {
    for (const element of violation.nodes) {
      const finding = `${violation.id}: ${element.target.join(" ")}`;
      findings.push(finding);
      details.push(`${finding}\n${element.failureSummary}\n`);
    }
  }

  await test.info().attach("accessibility findings", {
    body: details.join("\n") || "No rule found a fault",
    contentType: "text/plain",
  });
  return findings;
}
