// Same liveness status and cache semantics as GET; H3 suppresses the HEAD body.
export default defineEventHandler(event => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
  }
})
