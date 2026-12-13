export default defineEventHandler((event) => {
  if (!useRuntimeConfig(event).reviewPublicOnly) return;
  const path = getRequestURL(event).pathname;
  setResponseHeader(event, "Cache-Control", "no-store");
  setResponseHeader(event, "X-Robots-Tag", "noindex, nofollow");
  // Review-only session and reference content, never real Auth0 or protected production services.
  const method=getMethod(event)
  const allowedRead=["/api/v1/health","/api/v1/discovery","/api/v1/discovery-detail","/api/v1/review-session","/api/v1/review-download"]
  const allowedWrite=["/api/v1/review-sign-in","/api/v1/review-sign-out"]
  const blocked = path === "/auth" || path.startsWith("/auth/") ||
    (["GET","HEAD"].includes(method)?path.startsWith("/api/")&&!allowedRead.includes(path):method!=="POST"||!allowedWrite.includes(path));
  if (blocked) {
    throw createError({
      statusCode: 503,
      statusMessage: "This private preview has no isolated authentication or protected-service configuration",
    });
  }
});
