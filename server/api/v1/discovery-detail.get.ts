import { discoveryFor } from '../../utils/discovery-for'
import { hasReferenceContent,hasAccount } from '../../utils/account-session'
import { referenceRecords } from '../../services/reference-content'
import { publicResult } from '../../../shared/site/discovery'
import { sections, type SectionKey } from '../../../shared/site/navigation'
export default defineEventHandler(async event => {
  setResponseHeader(event,'Cache-Control','no-store')
  const q = getQuery(event)
  const value=(v:unknown)=>typeof v==='string'?v:''
  const section=value(q.section)
  if(!sections.some(s=>s.key===section)) throw createError({statusCode:404,statusMessage:'Page not found'})
  const result=await discoveryFor(event).detail({section:section as SectionKey,publicId:value(q.publicId),slug:value(q.slug),...(q.coursePublicId!==undefined||q.courseSlug!==undefined?{coursePublicId:value(q.coursePublicId),courseSlug:value(q.courseSlug)}:{})},hasAccount(event))
  if(result.status!=='found'||!hasReferenceContent(event))return result
  const record=referenceRecords.find(r=>r.publicId.toLowerCase()===value(q.publicId).toLowerCase()&&r.publication==='published')
  if(!record)throw createError({statusCode:404,statusMessage:'Page not found'})
  const related=record.type==='course'?referenceRecords.filter(r=>r.coursePublicId===record.publicId).map(r=>publicResult(r,referenceRecords,true)).filter(Boolean):[]
  return {...result,body:record.body,related,download:!!record.download}
})
