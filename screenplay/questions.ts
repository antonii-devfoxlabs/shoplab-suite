import { OrderPage } from "../pages/order-page.ts";
import { type Question } from "./actor.ts";

// The status of the order the actor has open
export const theOrderStatus: Question = (actor) =>
  new OrderPage(actor.page).status;

// What the order page says when it shows no order
export const theOrderMessage: Question = (actor) =>
  new OrderPage(actor.page).loadError;

// The order's line of one product, found by the product's name
export function theOrderLine(name: string): Question {
  return (actor) => new OrderPage(actor.page).line(name);
}

// The button that cancels the order the actor has open
export const theCancelOrderButton: Question = (actor) =>
  new OrderPage(actor.page).cancelOrderButton;
