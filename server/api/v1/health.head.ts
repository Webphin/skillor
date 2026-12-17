// Same liveness cache semantics as GET; HEAD must never be cached either.
export default defineEventHandler(event => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
})
