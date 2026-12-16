import { discoveryFor,referenceFor } from '../../utils/discovery-for'
import { hasReferenceContent,hasAccount } from '../../utils/account-session'
import { pgReferenceRepository } from '../../services/pg-reference'
import { orderedReferenceCurriculum,publicResult,resolveDetail } from '../../../shared/site/discovery'
import { sections, type SectionKey } from '../../../shared/site/navigation'
export default defineEventHandler(async event => {
  setResponseHeader(event,'Cache-Control','no-store')
  const q = getQuery(event)
  const value=(v:unknown)=>typeof v==='string'?v:''
  const section=value(q.section)
  if(!sections.some(s=>s.key===section)) throw createError({statusCode:404,statusMessage:'Page not found'})
  const request={section:section as SectionKey,publicId:value(q.publicId),slug:value(q.slug),...(q.coursePublicId!==undefined||q.courseSlug!==undefined?{coursePublicId:value(q.coursePublicId),courseSlug:value(q.courseSlug)}:{})}
  if(!hasReferenceContent(event))return discoveryFor(event).detail(request,hasAccount(event))
  // One consistent snapshot: authorization and body resolution cannot race
  // with unpublishing or access changes between separate queries.
  const referenceRecords=await referenceFor(event)!.content()
  const result=resolveDetail(referenceRecords,request,hasAccount(event),true)
  if(result.status!=='found')return result
  const record=referenceRecords.find(r=>r.publicId.toLowerCase()===value(q.publicId).toLowerCase()&&r.publication==='published')
  if(!record)throw createError({statusCode:404,statusMessage:'Page not found'})
  const course=record.type==='course'?record:record.type==='lesson'?referenceRecords.find(r=>r.type==='course'&&r.publicId.toLowerCase()===record.coursePublicId?.toLowerCase()):undefined
  const curriculum=course?orderedReferenceCurriculum(course,referenceRecords,true):[]
  const ordered=curriculum.flatMap(m=>m.lessons)
  const siblings=record.type==='lesson'?ordered:[]
  const i=siblings.findIndex(r=>r.url===result.metadata.url)
  const related=record.type==='course'?ordered:record.type==='lesson'?siblings.filter(r=>r.url!==result.metadata.url):referenceRecords.filter(r=>r.type===record.type&&r.publicId!==record.publicId&&r.classification.some(c=>record.classification.includes(c))).map(r=>publicResult(r,referenceRecords,true)).filter(Boolean).slice(0,12)
  // A course overview returns its complete published outline, not a capped
  // recommendation list. Lesson links follow the same authored order.
  const modules=record.type==='course'?curriculum:[]
  const subject=event.context.skillorSubject
  const registrationAvailable=record.type==='webinar'&&record.eventStatus==='upcoming'&&useRuntimeConfig(event).reviewAuth
  const registered=registrationAvailable&&hasAccount(event)&&typeof subject==='string'?await pgReferenceRepository.registered(record.publicId,subject):false
  return {...result,body:record.body,markdown:record.markdown||'',related,modules,previous:i>0?siblings[i-1]:null,next:i>=0?siblings[i+1]||null:null,download:!!record.download,eventStatus:record.eventStatus||null,registrationAvailable,registered,illustration:record.type==='article'?(record.classification.includes('Finance')?'finance':record.classification.includes('Marketing')?'marketing':null):null}
})
