// Process liveness only. This endpoint does not certify database or identity-provider readiness.
export default defineEventHandler(event => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
  }
})
