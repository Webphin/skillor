import { startUserSyncWorker } from "../utils/user-sync-queue";

export default defineNitroPlugin(() => {
  const config = useRuntimeConfig();
  if (config.reviewPublicOnly || config.reviewAuth) return;
  startUserSyncWorker();
});
