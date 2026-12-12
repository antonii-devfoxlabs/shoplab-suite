# Load

What the suite's load test checks, and where its numbers come from
(lesson 2.9.5). The test is `load/browse.ts`. It runs with k6, an
open-source load testing tool, in Docker: `npm run load`.

## Only against a shop you own

A load test sends many requests on purpose. Against a shop you do not
own, that is an attack on it. Against your own production, it can take
the shop down for real customers. So the test runs against two shops
only: the services on your computer, and the services the pipeline's
`load` job starts inside its own machine. The script refuses any other
address before it sends a request.

## The target

ShopLab's requirements ask for speed in one word, "quickly" (SL-8). A
threshold needs a number, so Kofi and the shop's owner wrote one down
on 12 December 2026:

| What                | The number                                        | Why                                                                            |
| ------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------ |
| Visitors at once    | 20, each taking a step every second or so         | The owner expects about 20 people at once in the busiest hour of a sale        |
| Answers in time     | 95 of every 100 answers within 200 ms (p95 < 200) | A page asks the API one to three times, so the whole page stays well under 1 s |
| Answers that failed | Fewer than 1 in 100 (`http_req_failed` < 1 %)     | A failed answer is a visitor who could not put a product in the cart           |
| Checks              | More than 99 in 100 pass (`checks` > 99 %)        | A check that fails does not fail the run by itself: only a threshold does      |

A threshold quotes this table. When the table changes, the owner
agrees first, then the thresholds change in the same pull request.

## The scenario and the profile

- **The scenario**: one visitor opens the catalogue, opens a product
  and puts it in the cart, with a second of think time after each
  step. Each virtual user runs it again and again, with a new cart
  every time.
- **The profile**: up to 20 virtual users in 20 seconds, 20 for 40
  seconds, down to none in 10. About 20 requests a second at the top,
  15 on average over the run.
- **The pipeline runs this short one** on every pull request and
  merge, in the `load` job. A stress test (well above the expected
  visitors), a breakpoint test (more and more, until something breaks)
  and a soak test (hours at the usual load) take longer than any stage
  can wait: run them by hand, on the services on your computer, before
  a sale. Point a run at another local address with
  `npm run load -- -e SHOPLAB_LOAD_URL=http://localhost:3570`.

## What it measured

On a MacBook Pro (Apple M2 Pro, 12 cores, 16 GB, macOS 26.5.2), with
Docker Desktop, on 12 December 2026:

| Run                             | Requests | p95      | p99      | Thresholds |
| ------------------------------- | -------- | -------- | -------- | ---------- |
| The services as they are        | 1125     | 15.65 ms | 23.74 ms | Passed     |
| The cart held to 5 % of one CPU | 861      | 2.09 s   | 4.39 s   | p95 failed |

Read the second row twice. The p95 failed, and the median stayed at
5 ms: most answers were as fast as ever, and the slow ones were all
the cart's. Fewer requests went out, because each virtual user waits
for its answer before its next step.

Each row is one of several runs. Over three runs as they are, the p95
went from 12.1 ms to 15.7 ms. Over three runs with the cart held, it
went from 289 ms to 2.64 s: a held container is far less steady, so
read one red run as "it fails", not as "it takes 2 s". On GitHub's
runners the cart held to 5 % still passed (p95 167.2 ms); held to 2 %
it failed (p95 1.69 s). The machine changes the numbers, which is why
the target is a line well clear of a healthy run.
