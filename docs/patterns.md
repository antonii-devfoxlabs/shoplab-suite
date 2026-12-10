# Problems in the test code, and their patterns

The problems this suite's test code has, the sign that shows each one,
and the pattern Module 3 uses against it. A pattern is added only where
its problem shows here, in three places or more, and only if the test
still shows what it is about (lesson 2.3.1).

Counted with `git grep` at tag `l2-m02`. Each lesson of Module 3 that
removes a problem updates its row.

| Problem                      | How to find it                                                    | In this suite                                               | Pattern                          | Lesson |
| ---------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------- | ------ |
| Test data built by hand      | `git grep -c -F ", 11)" -- tests`                                 | Done: products by name, `anOrder()`                         | Factory, Builder                 | 2.3.2  |
| The same steps in many tests | `git grep -n -F -e "ordersApi.place(" -e "placeOrder()" -- tests` | Done: `placeAnOrder()`, in 3 tests                          | Facade, domain action            | 2.3.3  |
| A branch for each variant    | `git grep -n "if (" -- tests helpers fixtures`                    | Done: 3 ways, chosen once, in `helpers/sign-in.ts`          | Strategy; Decorator: not yet     | 2.3.4  |
| One object every test shares | `git grep -n "storageState" -- tests helpers`                     | Done: 1 shared customer, read only, checked after each test | A singleton: read only, one door | 2.3.5  |
| Repeats that should stay     | Read the test: its values and its checks                          | "Desk Mat" in the titles and checks                         | None: keep them                  | 2.3.6  |
| Settings read everywhere     | `git grep -n "process.env" -- tests helpers`                      | 4 lines in 2 files                                          | One typed configuration          | 2.3.7  |
| A red that says nothing      | `git grep -c -F "test.step" -- tests helpers`                     | No named step anywhere                                      | Named steps, a matcher           | 2.3.8  |
