import type { UserSyncCacheGlobal } from "../../types/server/auth.ts";

const state = globalThis as typeof globalThis & UserSyncCacheGlobal;
const cache = (state.userSyncCache ??= new Map<string, number>());
const TTL = 60_000;
const CAPACITY = 10_000;

// Refreshes move to the end, so the first valid timestamp ends the sweep.
export function pruneUserSyncCache(now = Date.now()) {
  for (const [key, at] of cache) {
    if (now - at < TTL) break;
    cache.delete(key);
  }
}

export function isUserSyncRequired(id: string): boolean {
  pruneUserSyncCache();
  return !cache.has(id);
}

export function markUserSynced(id: string): void {
  const now = Date.now();
  pruneUserSyncCache(now);
  cache.delete(id);
  if (cache.size >= CAPACITY) {
    const oldest = cache.keys().next();
    if (!oldest.done) cache.delete(oldest.value);
  }
  cache.set(id, now);
}

export function invalidateUserSyncCache(id: string): void {
  cache.delete(id);
}
