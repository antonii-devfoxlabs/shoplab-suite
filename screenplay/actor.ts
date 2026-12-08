import { test, type Locator, type Page } from "@playwright/test";

// A task: what an actor does to reach one goal, in the shop's words.
// Its description names the step in the report: "Ana places an order".
export type Task = {
  description: string;
  performAs(actor: Actor): Promise<void>;
};

// A question: what an actor looks at. It answers with a locator, so the
// test's expect keeps retrying until the page agrees.
export type Question = (actor: Actor) => Locator;

// A person who uses the shop. Their ability is a browser of their own:
// its page, and the page's request, which shares the page's cookies.
export class Actor {
  readonly name: string;
  readonly page: Page;

  constructor(name: string, page: Page) {
    this.name = name;
    this.page = page;
  }

  // Performs the tasks in turn, each as a named step of the report
  async attemptsTo(...tasks: Task[]) {
    for (const task of tasks) {
      await test.step(`${this.name} ${task.description}`, () =>
        task.performAs(this));
    }
  }

  asks(question: Question) {
    return question(this);
  }
}
