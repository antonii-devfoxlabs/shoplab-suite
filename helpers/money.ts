// Money written as the shop writes it: €50.00. The locale is named, so
// every machine writes the same text. Without one, Node.js takes the
// machine's own, and a German laptop writes 50,00 € (lesson 2.5.5).
const shopMoney = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
});

// An amount in cents, as the shop's text shows it
export function euros(cents: number): string {
  return shopMoney.format(cents / 100);
}
