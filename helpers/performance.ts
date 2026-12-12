import { test, type Page } from "@playwright/test";

// What one visit to a page measured, in milliseconds from the start of
// the visit, as the browser itself reports it (lesson 2.9.6)
export type LoadMetrics = {
  // The first byte of the shop's answer arrived
  timeToFirstByte: number;
  // The first text or picture was drawn
  firstContentfulPaint: number;
  // The largest text or picture was drawn: the page looks loaded
  largestContentfulPaint: number;
  // How far parts of the page jumped while it loaded, with nobody
  // pressing anything. A score, not a time: 0 means nothing moved
  layoutShift: number;
};

// A layout shift as Chromium reports it. TypeScript's own types do not
// describe it yet, because only Chromium reports it
type LayoutShift = PerformanceEntry & {
  value: number;
  hadRecentInput: boolean;
};

// Reads the measures of the visit the page is on. Call it once the page
// shows what the visitor came for: it reads what the browser has drawn
// by then. The numbers go into the report as an attachment too
export async function loadMetrics(page: Page): Promise<LoadMetrics> {
  const metrics = await page.evaluate(async () => {
    // Two frames, so the browser has drawn the page and reported it
    await new Promise((drawn) =>
      requestAnimationFrame(() => requestAnimationFrame(drawn)),
    );
    // Some measures are kept only for an observer. Asked with buffered,
    // an observer gets the ones already reported, at once
    const reported = (type: string) => {
      const observer = new PerformanceObserver(() => {});
      observer.observe({ type, buffered: true });
      const entries = observer.takeRecords();
      observer.disconnect();
      return entries;
    };

    const [navigation] = performance.getEntriesByType(
      "navigation",
    ) as PerformanceNavigationTiming[];
    const [firstPaint] = performance.getEntriesByName(
      "first-contentful-paint",
    );
    // The browser reports a new largest element each time a larger one
    // is drawn: the last one counts
    const largest = reported("largest-contentful-paint").at(-1);
    const shifts = reported("layout-shift") as LayoutShift[];
    return {
      timeToFirstByte: navigation.responseStart,
      firstContentfulPaint: firstPaint.startTime,
      largestContentfulPaint: largest?.startTime ?? Number.NaN,
      layoutShift: shifts
        .filter((shift) => !shift.hadRecentInput)
        .reduce((sum, shift) => sum + shift.value, 0),
    };
  });

  const rounded: LoadMetrics = {
    timeToFirstByte: Math.round(metrics.timeToFirstByte),
    firstContentfulPaint: Math.round(metrics.firstContentfulPaint),
    largestContentfulPaint: Math.round(metrics.largestContentfulPaint),
    layoutShift: Number(metrics.layoutShift.toFixed(3)),
  };
  await test.info().attach("page metrics", {
    body: JSON.stringify(rounded, null, 2),
    contentType: "application/json",
  });
  return rounded;
}

// Does what interact does, and returns the longest time the page took
// from one of its presses or clicks to the next frame it drew: how
// Interaction to Next Paint (INP) counts one interaction. The browser
// reports only interactions of 16 ms or more, so 0 means faster than that
export async function interactionLatency(
  page: Page,
  interact: () => Promise<void>,
): Promise<number> {
  const durations = await page.evaluateHandle(() => {
    const seen: number[] = [];
    // 16 ms, the shortest the browser reports. The Event Timing standard
    // has durationThreshold; TypeScript's own types do not have it yet
    const options: PerformanceObserverInit & { durationThreshold: number } = {
      type: "event",
      durationThreshold: 16,
    };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as PerformanceEventTiming[]) {
        if (entry.interactionId > 0) {
          seen.push(entry.duration);
        }
      }
    }).observe(options);
    return seen;
  });

  await interact();

  const latency = await durations.evaluate(async (seen) => {
    // Two frames, so the browser has reported the interaction
    await new Promise((drawn) =>
      requestAnimationFrame(() => requestAnimationFrame(drawn)),
    );
    return Math.max(0, ...seen);
  });
  await test.info().attach("interaction latency", {
    body: `${latency} ms`,
    contentType: "text/plain",
  });
  return latency;
}
