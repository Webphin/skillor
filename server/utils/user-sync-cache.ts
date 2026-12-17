import type { UserSyncCacheGlobal } from '../../types/server/auth.ts';

const globalForCache = globalThis as typeof globalThis & UserSyncCacheGlobal;

const cache = (globalForCache.userSyncCache ??= new Map<string, number>());

const CACHE_TTL = 60_000;
const MAX_CACHE_ENTRIES = 10_000;

function pruneExpired(now: number): void {
  for (const [subject, lastSyncedAt] of cache) {
    if (now - lastSyncedAt >= CACHE_TTL) cache.delete(subject);
  }
}

export function isUserSyncRequired(auth0Id: string): boolean {
  const lastSyncedAt = cache.get(auth0Id);
  if (lastSyncedAt === undefined) return true;
  if (Date.now() - lastSyncedAt >= CACHE_TTL) {
    cache.delete(auth0Id);
    return true;
  }
  return false;
}

export function markUserSynced(auth0Id: string): void {
  const now = Date.now();
  if (cache.size >= MAX_CACHE_ENTRIES) pruneExpired(now);
  // Evict the oldest entry if the cache is still at capacity.
  if (!cache.has(auth0Id) && cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  // Reinsert to keep insertion order aligned with recent successful syncs.
  cache.delete(auth0Id);
  cache.set(auth0Id, now);
}

export function invalidateUserSyncCache(auth0Id: string): void {
  cache.delete(auth0Id);
}
