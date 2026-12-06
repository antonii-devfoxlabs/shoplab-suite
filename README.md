# ShopLab web tests

End-to-end tests of ShopLab's web pages, as a guest: the catalogue,
the product page and the cart. They run against build 1.0,
<https://shoplab-beige.vercel.app>, unless `SHOP_URL` names another
copy of the shop.

## Run them

You need Node.js 24.

```bash
npm install
npx playwright install chromium
npm test
```

## Before you push

`npm run verify` must pass. It runs the type check, the linter, the
layout check and every test.

Put a new product a spec needs in `src/data/products.ts`.

## About this branch

This branch of `shoplab-suite` belongs to the course Automation QA
from Zero, lesson 8.7. It is a ready-made suite written in another
team's style on purpose, so you can practise joining a suite you did
not write. Your own suite is your branch `my-suite`, in your own clone.
