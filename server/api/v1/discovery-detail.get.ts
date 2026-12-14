import { discoveryFor,referenceFor } from '../../utils/discovery-for'
import { hasReferenceContent,hasAccount } from '../../utils/account-session'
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
  const referenceRecords=await referenceFor(event)!.content()
  const record=referenceRecords.find(r=>r.publicId.toLowerCase()===value(q.publicId).toLowerCase()&&r.publication==='published')
  if(!record)throw createError({statusCode:404,statusMessage:'Page not found'})
  const related=referenceRecords.filter(r=>record.type==='course'?r.coursePublicId===record.publicId:r.type===record.type&&r.publicId!==record.publicId&&r.classification.some(c=>record.classification.includes(c))).map(r=>publicResult(r,referenceRecords,true)).filter(Boolean).slice(0,12)
  const modules=record.modules?.map(m=>({title:m.title,lessons:m.lessons.map(id=>related.find(l=>l?.url.includes('/'+id+'/'))).filter(Boolean)}))||[]
  const siblings=record.type==='lesson'?referenceRecords.filter(r=>r.coursePublicId===record.coursePublicId).map(r=>publicResult(r,referenceRecords,true)).filter(Boolean):[]
  const i=siblings.findIndex(r=>r?.url===result.metadata.url)
  return {...result,body:record.body,sections:record.sections||[],related,modules,previous:i>0?siblings[i-1]:null,next:i>=0?siblings[i+1]||null:null,download:!!record.download,eventStatus:record.eventStatus||null}
})
