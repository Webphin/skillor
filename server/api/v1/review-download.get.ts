import {requireReview,reviewSignedIn} from '../../utils/review-session'
import {referenceRecords} from '../../services/reference-content'
export default defineEventHandler(event=>{
  requireReview(event)
  if(!reviewSignedIn(event))throw createError({statusCode:401,statusMessage:'Sign in required'})
  const id=getQuery(event).id
  const record=referenceRecords.find(r=>r.type==='resource'&&r.publicId===id&&r.publication==='published'&&r.download)
  if(!record)throw createError({statusCode:404,statusMessage:'Resource not found'})
  setResponseHeader(event,'Content-Type','text/csv; charset=utf-8')
  setResponseHeader(event,'Content-Disposition','attachment; filename="'+record.slug+'.csv"')
  setResponseHeader(event,'X-Content-Type-Options','nosniff')
  return record.download
})
