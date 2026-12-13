export default defineEventHandler((event) => {
  if (!useRuntimeConfig(event).reviewPublicOnly) return;
  const path = getRequestURL(event).pathname;
  setResponseHeader(event, "Cache-Control", "no-store");
  setResponseHeader(event, "X-Robots-Tag", "noindex, nofollow");
  // Exact read-only discovery paths use the disconnected public metadata adapter.
  // Authentication and every other API remain fail-closed.
  const blocked = path === "/auth" || path.startsWith("/auth/") ||
    (path.startsWith("/api/") && !["/api/v1/health","/api/v1/discovery","/api/v1/discovery-detail"].includes(path)) ||
    !["GET", "HEAD"].includes(getMethod(event));
  if (blocked) {
    throw createError({
      statusCode: 503,
      statusMessage: "This private preview has no isolated authentication or protected-service configuration",
    });
  }
});
