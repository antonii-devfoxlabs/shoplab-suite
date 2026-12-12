import { check, sleep } from "k6";
import http from "k6/http";
import type { Options } from "k6/options";

// The load test (lesson 2.9.5): many visitors at once, each doing what
// one visitor does, and thresholds that turn the run red. The target
// comes from docs/load.md. It runs only against a shop on this machine,
// or in the pipeline's own job: a load test against a shop you do not
// own is an attack on it, and against your own production it can take
// the shop down.
//
//   npm run load
const shop = __ENV.SHOPLAB_LOAD_URL ?? "http://host.docker.internal:3570";
if (
  !/^http:\/\/(localhost|127\.0\.0\.1|host\.docker\.internal):/.test(shop)
) {
  throw new Error(`A load test runs only against a local shop, not ${shop}`);
}

export const options: Options = {
  // The load profile: up to 20 visitors in 20 seconds, 20 visitors for
  // 40 seconds, then down to none in 10
  stages: [
    { duration: "20s", target: 20 },
    { duration: "40s", target: 20 },
    { duration: "10s", target: 0 },
  ],
  // The target, as thresholds. When one is crossed, k6 exits with the
  // code 99, so the pipeline's job turns red
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<200"],
    checks: ["rate>0.99"],
  },
  summaryTrendStats: ["avg", "med", "p(95)", "p(99)", "max"],
};

type ProductList = { products: { id: number }[] };

// One visitor, from the catalogue to the cart. Each virtual user runs it
// again and again, with a new cart every time: k6 empties a virtual
// user's cookies before each run of this function
export default function () {
  const list = http.get(`${shop}/api/v1/products`, {
    tags: { name: "catalogue" },
  });
  check(list, {
    "the catalogue answers 200": (answer) => answer.status === 200,
  });
  const { products } = list.json() as unknown as ProductList;
  // A person reads the page before the next click: the think time
  sleep(1);

  const product = products[__ITER % products.length];
  const page = http.get(`${shop}/api/v1/products/${product.id}`, {
    tags: { name: "product" },
  });
  check(page, {
    "the product answers 200": (answer) => answer.status === 200,
  });
  sleep(1);

  const added = http.post(
    `${shop}/api/v1/cart/items`,
    JSON.stringify({ productId: product.id, quantity: 1 }),
    {
      headers: { "content-type": "application/json" },
      tags: { name: "add to cart" },
    },
  );
  check(added, { "the cart answers 201": (answer) => answer.status === 201 });
  sleep(1);
}
