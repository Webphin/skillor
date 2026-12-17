import {hasReferenceContent,hasAccount} from '../../utils/account-session'
import {referenceFor} from '../../utils/discovery-for'
export default defineEventHandler(async event=>{
  if(!hasReferenceContent(event))throw createError({statusCode:404,statusMessage:'Not found'})
  setResponseHeader(event,'Cache-Control','private, no-store')
  if(!hasAccount(event))throw createError({statusCode:401,statusMessage:'Sign in required'})
  const id=getQuery(event).id
  const repository=referenceFor(event)
  if(!repository)throw createError({statusCode:404,statusMessage:'Not found'})
  const referenceRecords=await repository.content()
  const record=referenceRecords.find(r=>(r.type==='resource'||r.type==='webinar')&&r.publicId===id&&r.publication==='published'&&r.download)
  if(!record)throw createError({statusCode:404,statusMessage:'Resource not found'})
  setResponseHeader(event,'Content-Type','text/csv; charset=utf-8')
  setResponseHeader(event,'Content-Disposition','attachment; filename="'+record.slug+'.csv"')
  setResponseHeader(event,'X-Content-Type-Options','nosniff')
  return record.download
})
