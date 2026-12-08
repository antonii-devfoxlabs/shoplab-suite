import { test, expect } from "../../fixtures/actors.ts";
import { deliveryAddress } from "../../domain/checkout.ts";
import {
  theOrderMessage,
  theOrderStatus,
} from "../../screenplay/questions.ts";
import {
  addsToTheCart,
  cancelsTheOrder,
  opensTheOrderOf,
  placesAnOrder,
  signsUp,
} from "../../screenplay/tasks.ts";

// Product 11 is the Desk Mat
const deskMat = 11;

test.describe("orders, as customers use them", { tag: "@SL-8" }, () => {
  test("a customer can cancel an order while it is Processing", async ({
    actorCalled,
  }) => {
    const ana = await actorCalled("Ana");

    await ana.attemptsTo(
      signsUp(),
      addsToTheCart(deskMat),
      placesAnOrder(deliveryAddress),
      cancelsTheOrder(),
    );

    await expect(ana.asks(theOrderStatus)).toHaveText("Cancelled");
  });

  test("a customer cannot open another customer's order", async ({
    actorCalled,
  }) => {
    const ana = await actorCalled("Ana");
    const ben = await actorCalled("Ben");

    await ana.attemptsTo(
      signsUp(),
      addsToTheCart(deskMat),
      placesAnOrder(deliveryAddress),
    );
    await ben.attemptsTo(signsUp(), opensTheOrderOf(ana));

    await expect(ben.asks(theOrderMessage)).toHaveText(
      "This order does not exist",
    );
  });
});
