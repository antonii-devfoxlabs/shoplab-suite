import { addToCart } from "../helpers/cart.ts";
import { signUpCustomer } from "../helpers/customers.ts";
import { CheckoutPage, type CheckoutForm } from "../pages/checkout-page.ts";
import { OrderPage } from "../pages/order-page.ts";
import { type Actor, type Task } from "./actor.ts";

// The tasks of a customer. Each one reaches a goal through the page
// clients and the helpers; none of them checks anything.

// Signs up a new invented customer with the actor's first name
export function signsUp(): Task {
  return {
    description: "signs up",
    performAs: async (actor) => {
      await signUpCustomer(actor.page.request, actor.name);
    },
  };
}

export function addsToTheCart(productId: number): Task {
  return {
    description: `adds product ${productId} to the cart`,
    performAs: async (actor) => {
      await addToCart(actor.page.request, productId);
    },
  };
}

export function placesAnOrder(address: CheckoutForm): Task {
  return {
    description: "places an order",
    performAs: async (actor) => {
      const checkout = new CheckoutPage(actor.page);
      await checkout.goto();
      await checkout.fill(address);
      await checkout.placeOrder();
      // The goal is reached when the order's own page shows its status
      await new OrderPage(actor.page).status.waitFor();
    },
  };
}

export function cancelsTheOrder(): Task {
  return {
    description: "cancels the order",
    performAs: async (actor) => {
      await new OrderPage(actor.page).cancelOrder();
    },
  };
}

// Opens the page another actor has open, in this actor's own browser
export function opensTheOrderOf(other: Actor): Task {
  return {
    description: `opens the order of ${other.name}`,
    performAs: async (actor) => {
      await actor.page.goto(other.page.url());
    },
  };
}
