# Visual tests

A functional test checks what a page says and does. A visual test
checks how it looks: it takes a screenshot and compares it with its
**baseline**, the approved picture kept beside the test (lesson 2.9.1).

## What runs, and where

| File                           | Screenshot    | What it leaves out                     |
| ------------------------------ | ------------- | -------------------------------------- |
| `tests/visual/home.spec.ts`    | `home.png`    | Nothing: the whole page, top to bottom |
| `tests/visual/account.spec.ts` | `account.png` | The email, under a pink mask           |

- The tests run in the project `visual`, and only in the browser
  server's browser (`npm run browser-server`, lesson 2.8.8). Without
  `SHOPLAB_BROWSER_SERVER` they are skipped with the reason.
- In the pipeline, the job `visual` starts the same server in Docker
  and runs the project against the deployed shop, as a guest, at every
  stage (`docs/pipeline.md`, lesson 2.9.12). The job gets no account
  pool and no sign-up, so the account page's test is skipped there,
  with the setup: it needs Ana Lopez. Its red keeps a report
  with the diff, `visual-report`.
- A masked part is checked by a functional test instead: the email by
  `tests/ui/account.spec.ts` (lesson 2.9.2).
- One baseline per screenshot, in `tests/visual/<file>-snapshots/`.
  The name has no system in it: the same Linux browser draws every
  picture, whatever system runs the tests.

## Noise, measured

Noise is a difference between two screenshots that is not a change to
the page. The course measured the home page on 12 December 2026
(MacBook Pro, Apple M2 Pro, macOS 26.5.2; browser server
`mcr.microsoft.com/playwright:v1.65.1-noble`), as pixels counted
different at each threshold:

| Against the baseline                   | Threshold 0 | 0.1    | 0.2 (default) |
| -------------------------------------- | ----------- | ------ | ------------- |
| The same image, ten runs               | 0           | 0      | 0             |
| The same image for x86 (`linux/amd64`) | 0           | 0      | 0             |
| Grey text one step lighter (`#5c6571`) | 4,581       | 0      | 0             |
| Grey text paler (`#8a929c`)            | 5,188       | 3,464  | 0             |
| Chrome on the Mac, its own fonts       | 25,648      | 20,866 | 18,110        |

- The threshold is how far a pixel's colour may move before it counts
  as different. The default, 0.2, let the paler grey through; the
  project sets 0.1.
- `maxDiffPixels` stays 0: in one image no run differed by a pixel. A
  tolerance in pixels is added only when runs show noise that the
  page itself causes, never to make a red green.
- A computer's own browser is not the baseline's browser: its fonts
  alone changed about 2% of the picture. That is why the tests run in
  the browser server.
- What Playwright already removes: it stops animations, hides the
  text cursor, waits for fonts, and takes screenshots until two in a
  row are the same.
- What the tests remove: data that differs per machine or run (the
  account's email) goes under `mask`.

## Review

A red visual test is read before anything is changed:

1. Open the report (`npx playwright show-report`) and look at the
   diff: **Diff**, **Actual**, **Expected**, **Side by side** and
   **Slider**.
2. Not meant: the page has a bug. Report it (`docs/bug-report.md`).
3. Noise: remove its cause (the environment, a mask). Never raise the
   threshold to make one red green.
4. Meant: update that screenshot alone, in the pull request that
   changes the page, so the reviewer sees the old and the new picture:

   ```bash
   SHOPLAB_BROWSER_SERVER=ws://127.0.0.1:3000/ \
     npx playwright test --project=visual tests/visual/home.spec.ts \
     --update-snapshots
   ```

   Without `SHOPLAB_BROWSER_SERVER` the test is skipped, and nothing is
   updated.

A Playwright upgrade can change how the browser draws a page: update
the baselines in the upgrade's own pull request, after looking at each
diff (lesson 2.8.2).
