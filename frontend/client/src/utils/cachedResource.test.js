import assert from "node:assert/strict";
import test from "node:test";
import { createCachedResource } from "./cachedResource.js";

test("return visits read cached data immediately without fetching again", async () => {
  let requests = 0;
  const items = [{ _id: "product" }];
  const resource = createCachedResource(async () => {
    requests += 1;
    return items;
  });
  assert.equal(resource.read(), undefined);
  await resource.load();
  assert.equal(resource.read(), items);
  assert.equal(await resource.load(), items);
  assert.equal(requests, 1);
});

test("concurrent mounts share one pending request", async () => {
  let resolve;
  let requests = 0;
  const resource = createCachedResource(() => {
    requests += 1;
    return new Promise((done) => { resolve = done; });
  });
  const first = resource.load();
  const second = resource.load();
  assert.equal(first, second);
  await Promise.resolve();
  assert.equal(requests, 1);
  resolve([]);
  await first;
  assert.deepEqual(resource.read(), []);
  await resource.load();
  assert.equal(requests, 1);
});

test("stale data stays visible during refresh and after a failed refresh", async () => {
  let resolve;
  let reject;
  const resource = createCachedResource(() => new Promise((done, fail) => {
    resolve = done;
    reject = fail;
  }), 0);
  const initial = resource.load();
  await Promise.resolve();
  resolve(["old"]);
  await initial;

  const failedRefresh = resource.load();
  await Promise.resolve();
  assert.deepEqual(resource.read(), ["old"]);
  reject(new Error("offline"));
  await assert.rejects(failedRefresh, /offline/);
  assert.deepEqual(resource.read(), ["old"]);

  const retry = resource.load();
  await Promise.resolve();
  assert.deepEqual(resource.read(), ["old"]);
  resolve(["new"]);
  await retry;
  assert.deepEqual(resource.read(), ["new"]);
});

test("an initial failure can be retried", async () => {
  let requests = 0;
  const resource = createCachedResource(() => {
    if (++requests === 1) throw new Error("offline");
    return ["loaded"];
  });
  await assert.rejects(resource.load(), /offline/);
  assert.equal(resource.read(), undefined);
  assert.deepEqual(await resource.load(), ["loaded"]);
});
