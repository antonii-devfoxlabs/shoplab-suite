import { test } from "@playwright/test";
import { settings } from "../config/settings.ts";

// A screenshot is compared only with a baseline drawn the same way: by
// the Linux browser of npm run browser-server, on every machine. Your
// own computer's browser draws text with its own fonts, so without the
// server a visual test is skipped with the reason (lesson 2.9.1).
export function skipWithoutBrowserServer() {
  test.skip(
    settings.SHOPLAB_BROWSER_SERVER === undefined,
    "draws in the browser server's browser; run npm run browser-server",
  );
}
