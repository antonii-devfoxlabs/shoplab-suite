// The products the tests put in a cart, each named once. A test that
// uses a product writes the name, deskMat, and never the shop's number
// for it, 11: the number lives here, so a reader sees which product a
// test uses, and a new number is one edit. A check is different: it
// writes the values it expects, 11 too (docs/layers.md).

// A product of build 1.0's catalogue: its number, and its name as the
// pages and the API show it. Every test of a worker shares these
// objects, so no test may change them: readonly (lesson 2.3.5).
export type Product = { readonly id: number; readonly name: string };

// In stock: the product most tests put in a cart
export const deskMat: Product = { id: 11, name: "Desk Mat" };

// In stock: a second product, for a cart of two lines
export const cableOrganizer: Product = { id: 10, name: "Cable Organizer" };

// In stock, at €29.99: a test multiplies its price
export const birdFeeder: Product = { id: 23, name: "Bird Feeder" };

// Out of stock on build 1.0: the shop refuses to put it in a cart
export const seedBox: Product = { id: 21, name: "Seed Box" };
