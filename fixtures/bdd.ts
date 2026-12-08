import { mergeTests } from "@playwright/test";
import { createBdd, test as bdd } from "playwright-bdd";
import { test as shop } from "./shop.ts";

// The shop's fixtures and playwright-bdd's own, merged into one test,
// for the steps of the feature files to use
export const test = mergeTests(bdd, shop);

// Given, When and Then, each tied to this test, so a step can ask for
// any fixture of the shop
export const { Given, When, Then } = createBdd(test);

export { expect } from "@playwright/test";
