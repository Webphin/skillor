export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event);
  if (!config.reviewPublicOnly && !config.reviewAuth) return;
  const path = getRequestURL(event).pathname;
  setResponseHeader(event, "Cache-Control", "no-store");
  setResponseHeader(event, "X-Robots-Tag", "noindex, nofollow");
  // Only explicit review routes; real authentication is available in reviewAuth mode only.
  const method=getMethod(event)
  const allowedRead=["/api/v1/health","/api/v1/discovery","/api/v1/discovery-detail","/api/v1/review-session","/api/v1/review-download","/api/v1/review-media","/api/v1/review-webinar-link"]
  const allowedWrite=["/api/v1/review-sign-in","/api/v1/review-sign-out","/api/v1/review-practice"]
  if(config.reviewAuth){
    if(path==='/auth/profile') throw createError({statusCode:404,statusMessage:'Not found'});
    if(path.startsWith('/auth/')) {
      if(!['/auth/login','/auth/callback','/auth/logout'].includes(path)||method!=='GET')throw createError({statusCode:404,statusMessage:'Not found'});
      return;
    }
    if(['/api/v1/review-webinar-registration','/api/v1/review-practice'].includes(path)&&method==='POST')return;
    if(!['GET','HEAD'].includes(method)||path.startsWith('/api/')&&!allowedRead.includes(path))throw createError({statusCode:503,statusMessage:'Outside the private authentication review scope'});
    return;
  }
  const blocked = path === "/auth" || path.startsWith("/auth/") ||
    (["GET","HEAD"].includes(method)?path.startsWith("/api/")&&!allowedRead.includes(path):method!=="POST"||!allowedWrite.includes(path));
  if (blocked) {
    throw createError({
      statusCode: 503,
      statusMessage: "This private preview has no isolated authentication or protected-service configuration",
    });
  }
});
