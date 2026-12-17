import test from "node:test";
import assert from "node:assert/strict";
import { createSyncScheduler } from "../../server/services/sync-scheduler.ts";
import {
  markUserSynced,
  isUserSyncRequired,
  pruneUserSyncCache,
} from "../../server/utils/user-sync-cache.ts";

test("a concurrent update survives the older write and is published once", async () => {
  const jobs = new Map(),
    writes = [],
    success = [];
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const queue = createSyncScheduler(jobs, {
    now: () => 100,
    success: (id) => success.push(id),
    write: async (p) => {
      writes.push(p.name);
      await gate;
    },
  });
  const first = queue.submit({ sub: "fixture", name: "old" });
  await queue.submit({ sub: "fixture", name: "new" });
  await queue.drain();
  assert.deepEqual(writes, ["old"]);
  release();
  await first;
  assert.equal(jobs.size, 1);
  assert.deepEqual(success, []);
  await Promise.all([queue.drain(), queue.drain()]);
  assert.deepEqual(writes, ["old", "new"]);
  assert.deepEqual(success, ["fixture"]);
  assert.equal(jobs.size, 0);
});

test("permanent failures stop retrying without retaining a stale success or logging profile data", async (t) => {
  let now = 0,
    calls = 0;
  const warn = t.mock.method(console, "warn", () => {});
  const error = t.mock.method(console, "error", () => {});
  const jobs = new Map();
  const queue = createSyncScheduler(jobs, {
    now: () => now,
    success: () => assert.fail(),
    write: async () => {
      calls++;
      throw Error("private fixture");
    },
  });
  await queue.submit({ sub: "sensitive-identifier" });
  await queue.drain();
  assert.equal(calls, 1);
  for (let i = 0; i < 12; i++) {
    now += 310000;
    await queue.drain();
  }
  assert.equal(calls, 8);
  assert.equal(jobs.size, 0);
  assert.doesNotMatch(
    JSON.stringify(
      [...warn.mock.calls, ...error.mock.calls].map((c) => c.arguments),
    ),
    /sensitive-identifier|private fixture/,
  );
  await queue.submit({ sub: "sensitive-identifier" });
  assert.equal(calls, 9);
});

test("cache expires without another request for that account and evicts oldest first", () => {
  for (let i = 0; i <= 10000; i++) markUserSynced(String(i));
  assert.equal(isUserSyncRequired("0"), true);
  assert.equal(isUserSyncRequired("10000"), false);
  pruneUserSyncCache(Date.now() + 60001);
  assert.equal(globalThis.userSyncCache.size, 0);
});
