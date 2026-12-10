# What can change a test's result

A test is deterministic when the same test, run against the same build
of the shop, always gives the same verdict. Anything else the test
reads can change between two runs and flip it: a hidden input. This
file lists the six sources of hidden inputs, the sign each leaves in a
run, how to turn each one on purpose (the dial), and how this suite
locks it (lesson 2.5.1).

Turn one dial at a time, from a green run. A dial that flips the
verdict has found a hidden input: lock it, then turn every dial again.

| Source      | What changes between runs                                   | The sign it leaves                   | Turn the dial                                                 | How this suite locks it                                                                                  | Lesson          |
| ----------- | ----------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------- |
| Order       | Which tests ran before this one, in the same worker         | Red only alone, or only after a test | `npx playwright test --shuffle`                               | Each test arranges its own data, on a new page; `fullyParallel: true`                                    | 2.8, 10.5       |
| Time        | The date and the hour; the minute turning during a test     | Red at some hours, or near midnight  | Wait in the test until the minute turns; run it near midnight | A moment the test chooses (`page.route`), checked as written text; the services' tests set their clock   | 2.4.5           |
| Concurrency | Which tests run at the same time, on what they share        | Red only with several workers        | `npx playwright test --repeat-each=8 --workers=8`             | Accounts of each worker's own (`parallelIndex`); the shared customer is read only, behind a door         | 2.3.5, 2.4.3    |
| Data        | What earlier tests and runs left in the shop                | Red only on the second run           | Run it twice                                                  | Data the test makes; clean before the test, in the fixture; check only what the test made                | 2.4.1–2.4.4     |
| Network     | How fast and how well each answer arrives                   | Red on a slow line; a timeout        | `page.route` an answer late, or failed                        | Wait on an element or a response, never a fixed time; third parties stubbed or played by a stand-in      | 5.4, 5.7, 2.4.6 |
| Environment | The machine: its time zone, the browser, the shop, settings | Red only on CI, or on one machine    | `TZ=UTC`; `SHOPLAB_ENV=services`; the run in a container      | `timezoneId` and `locale` in `playwright.config.ts`; every setting in `config/settings.ts`; pinned tools | 10.3, 2.3.7     |

Every lock holds within a range. The network lock holds while an
answer comes within the check's timeout, 5 seconds here; past it the
test is red. When a dial flips a test that was locked, that range has
been passed: find out why the shop got slower, and do not raise the
timeout to hide it.
