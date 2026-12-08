import { OrderPage } from "../pages/order-page.ts";
import { type Question } from "./actor.ts";

// The status of the order the actor has open
export const theOrderStatus: Question = (actor) =>
  new OrderPage(actor.page).status;

// What the order page says when it shows no order
export const theOrderMessage: Question = (actor) =>
  new OrderPage(actor.page).loadError;
