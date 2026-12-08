import { test, expect } from "../../fixtures/actors.ts";
import { deliveryAddress } from "../../domain/checkout.ts";
import {
  theCancelOrderButton,
  theOrderLine,
} from "../../screenplay/questions.ts";
import {
  addsToTheCart,
  placesAnOrder,
  signsUp,
} from "../../screenplay/tasks.ts";

// Product 11 is the Desk Mat
const deskMat = 11;

// The checkout test of tests/ui/checkout.spec.ts, written as what a
// customer does: a prototype, to compare the two ways on one test
test.describe("the checkout, as a customer uses it", { tag: "@SL-7" }, () => {
  test("a customer places an order when every field is filled", async ({
    actorCalled,
  }) => {
    const ana = await actorCalled("Ana");

    await ana.attemptsTo(
      signsUp(),
      addsToTheCart(deskMat),
      placesAnOrder(deliveryAddress),
    );

    await expect(ana.asks(theCancelOrderButton)).toBeVisible();
    await expect(ana.asks(theOrderLine("Desk Mat"))).toBeVisible();
  });
});
