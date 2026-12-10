import { type OrderRequest } from "../api/orders-api.ts";

// The shop's words for a checkout, kept in one place. The UI tests and
// the API tests both read them, so a change to the address is one edit.

// What a customer types into the checkout form. Every test of a worker
// shares the address below, so no test may change it: readonly
// (lesson 2.3.5).
export type Address = {
  readonly fullName: string;
  readonly phone: string;
  readonly addressLine: string;
  readonly city: string;
  readonly postcode: string;
};

// A delivery address of an invented customer: valid, and used only in
// tests
export const deliveryAddress: Address = {
  fullName: "Ana Lopez",
  phone: "+44 20 7946 0000",
  addressLine: "1 Test Street",
  city: "London",
  postcode: "SW1A1AA",
};

// The ways an order can travel (SL-6)
export type DeliveryMethod = "courier" | "post" | "pickup";

// Builds the details of an order, one step at a time. It starts as a
// valid courier order to the address above. Each step changes one
// thing, in the shop's words, and hands back the builder, so the steps
// chain. build() hands back the details.
export class OrderBuilder {
  // The key stays empty here: build() makes a new one on every call
  details: OrderRequest = {
    deliveryMethod: "courier",
    ...deliveryAddress,
    idempotencyKey: "",
  };

  deliveredBy(method: DeliveryMethod) {
    this.details.deliveryMethod = method;
    return this;
  }

  // The name the order is for, in place of Ana Lopez
  withFullName(fullName: string) {
    this.details.fullName = fullName;
    return this;
  }

  withPhone(phone: string) {
    this.details.phone = phone;
    return this;
  }

  // The three fields of the address, empty. Courier and post need all
  // three; a pickup point needs none (SL-6).
  withoutAddress() {
    this.details.addressLine = "";
    this.details.city = "";
    this.details.postcode = "";
    return this;
  }

  build(): OrderRequest {
    return {
      ...this.details,
      idempotencyKey: `order-${crypto.randomUUID()}`,
    };
  }
}

// A new builder for each order. Start every test from here: a builder
// kept between tests carries one test's steps into the next.
export function anOrder() {
  return new OrderBuilder();
}
