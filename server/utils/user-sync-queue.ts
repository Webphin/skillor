import { setInterval } from "node:timers";
import { syncUser } from "../services/user-sync.service";
import { createSyncScheduler } from "../services/sync-scheduler";
import { markUserSynced, pruneUserSyncCache } from "./user-sync-cache";
import type {
  QueueJob,
  UserSyncQueueGlobal,
  UserSyncQueueState,
} from "../../types/server/auth.ts";

const globalQueue = globalThis as typeof globalThis & UserSyncQueueGlobal;
const state: UserSyncQueueState = (globalQueue.userSyncQueueState ??= {
  jobs: new Map<string, QueueJob>(),
  workerStarted: false,
  processing: false,
});
const scheduler = createSyncScheduler(state.jobs, {
  write: syncUser,
  success: markUserSynced,
  now: Date.now,
});
export const scheduleUserSync = scheduler.submit;

export async function processUserSyncQueue() {
  if (state.processing) return;
  state.processing = true;
  try {
    pruneUserSyncCache();
    await scheduler.drain();
  } finally {
    state.processing = false;
  }
}

export function startUserSyncWorker() {
  if (state.workerStarted) return;
  state.workerStarted = true;
  state.timer = setInterval(() => {
    void processUserSyncQueue();
  }, 10_000);
  state.timer.unref();
}

export function getUserSyncQueueStats() {
  return {
    pending: state.jobs.size,
    processing: state.processing,
    workerStarted: state.workerStarted,
  };
}
