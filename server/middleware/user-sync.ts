import { acceptedDevelopmentIdentity, developmentConnection, isolatedDatabase } from "../../shared/site/auth-review";
import { safeReturnTo } from "../../shared/site/navigation";
import { syncUser } from "../services/user-sync.service";
import { enqueueUserSync } from "../utils/user-sync-queue";
import {
  isUserSyncRequired,
  markUserSynced,
  invalidateUserSyncCache,
} from "../utils/user-sync-cache";

export default defineEventHandler(async (event) => {
  // Public-only preview never creates or consumes a student session.
  if (useRuntimeConfig(event).reviewPublicOnly) return;
  const config = useRuntimeConfig(event);
  const path = getRequestURL(event).pathname;
  if (config.reviewAuth) {
    // Runtime override must not bypass the build-time endpoint guard.
    if (!isolatedDatabase(process.env)) throw createError({statusCode:503,statusMessage:'Development database not verified'});
    setResponseHeader(event,'Cache-Control','private, no-store');
    if (path === '/auth/login') {
      if (getMethod(event) !== 'GET') throw createError({statusCode:405});
      const q = getQuery(event);
      const url = await useAuth0(event).startInteractiveLogin({
        appState: { returnTo: safeReturnTo(q.returnTo) },
        authorizationParams: { connection: developmentConnection, prompt: 'login', ...(q.screen_hint === 'signup' ? {screen_hint:'signup'} : {}) },
      });
      return sendRedirect(event,url.href);
    }
  }

  if (
    path.startsWith("/auth/") ||
    path.startsWith("/api/auth/") ||
    path.startsWith("/_nuxt/") ||
    path === "/favicon.ico"
  ) {
    return;
  }

  const auth0 = useAuth0(event);

  let session;

  try {
    session = await auth0.getSession();
  } catch {
    return;
  }

  const auth0User = session?.user;

  if (!auth0User?.sub) return;
  // Only SDK-verified claims may authorize development access or user sync.
  if (config.reviewAuth && !acceptedDevelopmentIdentity(auth0User)) return;
  event.context.skillorAccount = true;

  const user = {
    sub: auth0User.sub,
    email: auth0User.email,
    name: auth0User.name,
    picture: auth0User.picture,
  };

  if (!isUserSyncRequired(user.sub)) {
    return;
  }

  try {
    await syncUser(user);

    markUserSynced(user.sub);
  } catch (error) {
    invalidateUserSyncCache(user.sub);

    enqueueUserSync(user);

    console.error("[USER_SYNC] Synchronization failed", {
      auth0Id: user.sub,
      error,
    });
  }
});
