import { assertReviewEnvironment, isDatabaseSubject, reviewLoginOptions, reviewTargetConfirmed } from "../../shared/site/auth-review";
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
    let origin: string;
    try { origin = assertReviewEnvironment(process.env); }
    catch { throw createError({statusCode:503,statusMessage:'Development environment not verified'}); }
    if (!reviewTargetConfirmed(process.env) || config.auth0.appBaseUrl !== origin ||
        config.auth0.clientId !== process.env.NUXT_AUTH0_CLIENT_ID ||
        config.auth0.domain !== process.env.NUXT_AUTH0_DOMAIN ||
        config.auth0.clientSecret !== process.env.NUXT_AUTH0_CLIENT_SECRET ||
        config.auth0.sessionSecret !== process.env.NUXT_AUTH0_SESSION_SECRET) {
      throw createError({statusCode:503,statusMessage:'Development Auth0 configuration mismatch'});
    }
    setResponseHeader(event,'Cache-Control','private, no-store');
    if (path === '/auth/login') {
      if (getMethod(event) !== 'GET') throw createError({statusCode:405});
      const q = getQuery(event);
      if (q.screen_hint === 'signup') throw createError({statusCode:403,statusMessage:'Development signup is disabled'});
      const url = await useAuth0(event).startInteractiveLogin(reviewLoginOptions(safeReturnTo(q.returnTo), origin));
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

  let session;

  try {
    // A failed SDK initialization or session read is not an authenticated user.
    session = await useAuth0(event).getSession();
  } catch {
    return;
  }

  const auth0User = session?.user;

  if (!auth0User?.sub) return;
  // Only the verified SDK session is trusted. Native Auth0 connection
  // restrictions, not a client hint or subject prefix, isolate the two databases.
  if (config.reviewAuth && !isDatabaseSubject(auth0User)) return;
  event.context.skillorAccount = true;
  event.context.skillorSubject = auth0User.sub;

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
    await syncUser(user, Boolean(config.reviewAuth));

    markUserSynced(user.sub);
  } catch {
    invalidateUserSyncCache(user.sub);

    // Preview requests may retry on a subsequent visit; never start a
    // background preview worker that can outlive the validated request context.
    if (!config.reviewAuth) enqueueUserSync(user);

    // Do not log Auth0 subjects, emails, session details or raw database errors.
    // They may contain personal data, credentials or connection information.
    console.error(config.reviewAuth
      ? "[USER_SYNC] Development synchronization failed"
      : "[USER_SYNC] Synchronization failed");
  }
});

