// Invented people for the suite's tests (lesson 2.4.9). Nobody here is
// real, and no test data is copied from the shop's customers.
//
// Each name is chosen for its shape: a kind of name real customers
// write, which the shop must keep exactly as it was typed. The shapes
// came from counting, never from copying: how many names hold an
// apostrophe, or letters outside A to Z. A count names nobody.
export type InventedName = {
  // What makes this name hard for code, in a few words
  shape: string;
  fullName: string;
};

export const inventedNames: InventedName[] = [
  {
    shape: "an accent, an apostrophe and a hyphen",
    fullName: "Siobhán O'Neill-Brady",
  },
  { shape: "Cyrillic letters", fullName: "Олена Коваленко" },
  { shape: "Chinese characters", fullName: "李娜" },
  { shape: "Arabic, written right to left", fullName: "عمر حداد" },
];
