import { chromium, type Page } from "@playwright/test";
import { settings } from "../config/settings.ts";

// Opens one page of the shop as a guest, a few times, each time in a new
// context, and prints when its navigation reached each moment and what
// the page loaded: the requests by type and host, with their size. Read
// it before you block a resource in a test (lesson 2.7.6).
//
//   npm run page-requests -- /products/11       three visits
//   npm run page-requests -- /products/11 5     five visits
const path = process.argv[2] ?? "/";
const visits = Number(process.argv[3] ?? "3");

type Loaded = { type: string; host: string; bytes: number };

// The moments of one visit, in milliseconds from the start of page.goto
const moments = {
  "Answer arrived (commit)": [] as number[],
  "DOM ready (domcontentloaded)": [] as number[],
  "All loaded (load)": [] as number[],
  "The heading shows": [] as number[],
};

const browser = await chromium.launch();
let loaded: Loaded[] = [];
for (let visit = 0; visit < visits; visit++) {
  const context = await browser.newContext({ baseURL: settings.SHOPLAB_URL });
  const page = await context.newPage();
  const requests = listRequests(page);
  const start = performance.now();
  const at = async (moment: keyof typeof moments, done: Promise<unknown>) => {
    await done;
    moments[moment].push(performance.now() - start);
  };
  await at(
    "Answer arrived (commit)",
    page.goto(path, { waitUntil: "commit" }),
  );
  await Promise.all([
    at(
      "DOM ready (domcontentloaded)",
      page.waitForLoadState("domcontentloaded"),
    ),
    at("All loaded (load)", page.waitForLoadState("load")),
    at(
      "The heading shows",
      page.getByRole("heading", { level: 1 }).waitFor(),
    ),
  ]);
  // A test never waits for a quiet network (lesson 1.5.7). This script
  // does, once it has its moments: it must see the requests the page
  // makes after load too, such as a picture drawn from fetched data.
  await page.waitForLoadState("networkidle");
  await context.close();
  loaded = await requests;
}
await browser.close();

console.log(`${path} on ${settings.SHOPLAB_URL}, ${visits} guest visits`);
console.log("\nWhen page.goto would return, by its waitUntil, and after");
for (const [moment, times] of Object.entries(moments)) {
  console.log(`  ${moment.padEnd(30)}${spread(times)}`);
}

const kilobytes = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;
const all = loaded.reduce((total, request) => total + request.bytes, 0);
console.log(
  `\nWhat the page loaded on the last visit: ${loaded.length} requests, ` +
    kilobytes(all),
);
const groups = new Map<string, Loaded[]>();
for (const request of loaded) {
  const key = `${request.type} ${request.host}`;
  groups.set(key, [...(groups.get(key) ?? []), request]);
}
const byBytes = [...groups.values()].toSorted((a, b) => total(b) - total(a));
for (const group of byBytes) {
  const { type, host } = group[0];
  const size = kilobytes(total(group)).padStart(10);
  console.log(
    `  ${type.padEnd(11)}${String(group.length).padStart(3)}${size}  ${host}`,
  );
}

// Every request the page finishes, with the size of its answer, until
// the promise is read
function listRequests(page: Page): Promise<Loaded[]> {
  const sizes: Promise<Loaded>[] = [];
  page.on("requestfinished", (request) => {
    sizes.push(
      request.sizes().then((size) => ({
        type: request.resourceType(),
        host: new URL(request.url()).host,
        bytes: size.responseBodySize,
      })),
    );
  });
  return new Promise((resolve) => {
    page.once("close", () => resolve(Promise.all(sizes)));
  });
}

function total(group: Loaded[]) {
  return group.reduce((sum, request) => sum + request.bytes, 0);
}

// The middle of the times, and the lowest and highest in brackets
function spread(times: number[]) {
  const sorted = times.toSorted((a, b) => a - b);
  const middle = sorted[Math.floor(sorted.length / 2)];
  const low = sorted[0].toFixed(0);
  const high = sorted[sorted.length - 1].toFixed(0);
  return `${middle.toFixed(0).padStart(5)} ms  (${low}–${high})`;
}
