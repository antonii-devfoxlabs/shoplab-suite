import { settings } from "./settings.ts";

// Prints the settings a run would use, after every layer, with the
// password hidden: npm run settings
const shown = { ...settings };
if (shown.SHOPLAB_CUSTOMER_PASSWORD) {
  shown.SHOPLAB_CUSTOMER_PASSWORD = "(hidden)";
}
console.log(shown);
