# ShopLab suite

The test suite you build in **Automation QA from Zero**, Level 1, a
devfoxlabs course. It tests ShopLab, a small practice shop with a
web interface and a REST API, build 1.0:
<https://shoplab-beige.vercel.app>.

The suite starts as one ready-made test and grows lesson by lesson
into a suite that runs on every push, in parallel, with a report.
Every test here passes on ShopLab build 1.0.

## What is here

| Path                   | What                                                 |
| ---------------------- | ---------------------------------------------------- |
| `tests/cart.spec.ts`   | The ready-made test: adding a product to the cart    |
| `playwright.config.ts` | Where the tests are, and the shop's address          |
| `package.json`         | The tools the suite needs, at fixed versions         |
| `tsconfig.json`        | How TypeScript checks the test code                  |

The course explains every file. Lesson 1.1 reads the test for its
three parts; lesson 1.6 installs the tools and runs it; Module 2
writes tests line by line and explains the runner and the config.
Until then, treat the files you have not met yet as ready-made.

## Run it

You need Node.js 24 and Git.

```bash
npm install
```

```bash
npx playwright install chromium
```

```bash
npx playwright test
```

`npx tsc --noEmit` checks the test code without running it.

## One tag per module

The suite is tagged at the end of each module, so you can compare
your work with the course's at the same point:

| Tag   | The suite at the end of                  |
| ----- | ---------------------------------------- |
| `m01` | Module 1, What Automation Is For         |

```bash
git checkout m01
```

## Use invented data only

ShopLab is a practice shop that other learners use too. Its data is
readable by them. Use invented names and `@example.com` addresses,
never your own.
