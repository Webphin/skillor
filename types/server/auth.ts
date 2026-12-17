import type { setInterval } from "node:timers";

export interface Auth0User {
  sub: string;
  email?: string;
  name?: string;
  picture?: string;
}

export interface QueueJob {
  running: boolean;
  user: Auth0User;
  attempts: number;
  nextRetryAt: number;
}
export interface UserSyncQueueState {
  jobs: Map<string, QueueJob>;
  workerStarted: boolean;
  processing: boolean;
  timer?: ReturnType<typeof setInterval>;
}
export interface UserSyncQueueGlobal {
  userSyncQueueState?: UserSyncQueueState;
}
export interface UserSyncCacheGlobal {
  userSyncCache?: Map<string, number>;
}

/** Nuxt module tuple for the existing authenticated development build. */
export interface ReviewAuthModuleOptions {
  ssrUser: boolean;
  hydrateUser: boolean;
}
export type ReviewAuthModuleEntry = [string, ReviewAuthModuleOptions];

export interface SyncDependencies {
  write: (user: Auth0User) => Promise<unknown>;
  success: (id: string) => void;
  now: () => number;
}
