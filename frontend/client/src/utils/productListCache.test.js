import assert from "node:assert/strict";
import test from "node:test";
import { createProductListCache } from "./productListCache.js";

test("Home and the default Products page share data and pending requests", async () => {
  let requests = 0;
  const getResource = createProductListCache(async () => {
    requests += 1;
    return [{ _id: "product" }];
  });
  const home = getResource({ limit: 24 });
  const listing = getResource({ sort: "latest", q: "", category: "", page: 1 });
  assert.equal(home, listing);
  assert.equal(home.load(), listing.load());
  await home.load();
  assert.deepEqual(listing.read(), [{ _id: "product" }]);
  await listing.load();
  assert.equal(requests, 1);
});

test("different filters, sorts and pages keep separate cached results", async () => {
  const getResource = createProductListCache(async (params) => [params]);
  const variants = [
    {}, { q: "shoe" }, { category: "Fashion" }, { sort: "priceAsc" },
    { minPrice: 100 }, { maxPrice: 200 }, { rating: 4 }, { location: "Kandy" },
    { page: 2 }, { limit: 12 },
  ].map(getResource);
  assert.equal(new Set(variants).size, variants.length);
  await Promise.all(variants.map((resource) => resource.load()));
  assert.equal(getResource({ category: "Fashion" }), variants[2]);
  assert.equal(getResource({ rating: "4" }), variants[6]);
  assert.equal(getResource({ category: "Fashion" }).read()[0].category, "Fashion");
});

test("invalid responses are not cached and can be retried", async () => {
  let attempts = 0;
  const getResource = createProductListCache(async () => ++attempts === 1 ? { message: "error" } : []);
  const resource = getResource();
  await assert.rejects(resource.load(), /Failed to load products/);
  assert.equal(resource.read(), undefined);
  assert.deepEqual(await resource.load(), []);
});

test("query cache stays bounded and retains recently used entries", () => {
  const getResource = createProductListCache(async () => []);
  const recent = getResource();
  const oldest = getResource({ q: "old" });
  for (let i = 0; i < 28; i++) getResource({ q: String(i) });
  assert.equal(getResource(), recent);
  getResource({ q: "new" });
  assert.equal(getResource(), recent);
  assert.notEqual(getResource({ q: "old" }), oldest);
});
