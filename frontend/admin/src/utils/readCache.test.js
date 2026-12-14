import test from "node:test";
import assert from "node:assert/strict";
import { createReadCache } from "./readCache.js";

test("repeat and concurrent reads reuse one request", async () => {
  const cache = createReadCache();
  let count = 0;
  const request = { key: "products", scope: "a", load: async () => ++count };
  assert.deepEqual(await Promise.all([cache.run(request), cache.run(request)]), [1, 1]);
  assert.equal(await cache.run(request), 1);
  assert.equal(count, 1);
});

test("different accounts and filters do not reuse results", async () => {
  const cache = createReadCache();
  let count = 0;
  const request = { key: "products", scope: "a", load: async () => ++count };
  assert.equal(await cache.run(request), 1);
  assert.equal(await cache.run({ ...request, key: "products?status=active" }), 2);
  assert.equal(await cache.run({ ...request, scope: "b" }), 3);
  assert.equal(await cache.run(request), 4);
});

test("writes invalidate all services and old pending reads cannot restore cache", async () => {
  const cache = createReadCache();
  let finish;
  const old = cache.run({ key: "products", scope: "a", load: () => new Promise((resolve) => { finish = resolve; }) });
  await Promise.resolve();
  await cache.run({ key: "save", scope: "a", mutation: true, load: async () => "saved" });
  const request = { key: "products", scope: "a", load: async () => "new" };
  assert.equal(await cache.run(request), "new");
  finish("old");
  await old;
  assert.equal(await cache.run(request), "new");
});

test("expired data and explicit refresh go to the server", async () => {
  const cache = createReadCache(0);
  let count = 0;
  const request = { key: "orders", scope: "a", load: async () => ++count };
  assert.equal(await cache.run(request), 1);
  assert.equal(await cache.run(request), 2);
  const freshCache = createReadCache();
  assert.equal(await freshCache.run(request), 3);
  assert.equal(await freshCache.run({ ...request, cache: false }), 4);
  assert.equal(await freshCache.run(request), 5);
});

test("failed requests can retry and failed writes also clear cached data", async () => {
  const cache = createReadCache();
  const fail = () => { throw new Error("offline"); };
  await assert.rejects(cache.run({ key: "orders", scope: "a", load: fail }), /offline/);
  let count = 0;
  const request = { key: "orders", scope: "a", load: async () => ++count };
  assert.equal(await cache.run(request), 1);
  await assert.rejects(cache.run({ key: "save", scope: "a", mutation: true, load: fail }), /offline/);
  assert.equal(await cache.run(request), 2);
});
