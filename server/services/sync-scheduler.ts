import type {
  Auth0User,
  QueueJob,
  SyncDependencies,
} from "../../types/server/auth.ts";

const MAX_JOBS = 10_000;
const MAX_FAILURES = 8;

// The initial request and retries share one writer per subject. Preserve the
// newest snapshot if a profile changes while a database call is outstanding.
export function createSyncScheduler(
  jobs: Map<string, QueueJob>,
  deps: SyncDependencies,
) {
  async function run(job: QueueJob) {
    if (job.running) return;
    const user = job.user;
    job.running = true;
    try {
      await deps.write(user);
      if (user !== job.user) {
        job.attempts = 0;
        job.nextRetryAt = deps.now();
        return;
      }
      jobs.delete(user.sub);
      deps.success(user.sub);
    } catch {
      if (user !== job.user) {
        job.nextRetryAt = deps.now();
        job.attempts = 0;
        return;
      }
      job.attempts++;
      if (job.attempts >= MAX_FAILURES) {
        jobs.delete(user.sub);
        console.error(
          "[USER_SYNC_QUEUE] Retry limit reached. Next visit will retry.",
        );
        return;
      }
      const delay = Math.min(5_000 * 2 ** (job.attempts - 1), 300_000);
      job.nextRetryAt = deps.now() + delay + Math.floor(Math.random() * 1000);
      console.warn("[USER_SYNC_QUEUE] Write deferred", {
        attempts: job.attempts,
      });
    } finally {
      job.running = false;
    }
  }

  async function submit(profile: Auth0User) {
    const existing = jobs.get(profile.sub);
    if (existing) {
      const prior = existing.user;
      if (
        prior.email !== profile.email ||
        prior.name !== profile.name ||
        prior.picture !== profile.picture
      ) {
        existing.user = { ...profile };
      }
      return;
    }
    if (jobs.size >= MAX_JOBS) {
      console.error("[USER_SYNC_QUEUE] Capacity reached");
      return;
    }
    const job: QueueJob = {
      user: { ...profile },
      running: false,
      attempts: 0,
      nextRetryAt: deps.now(),
    };
    jobs.set(profile.sub, job);
    await run(job);
  }

  async function drain() {
    const now = deps.now();
    for (const job of jobs.values()) {
      if (!job.running && job.nextRetryAt <= now) await run(job);
    }
  }
  return { submit, drain };
}
