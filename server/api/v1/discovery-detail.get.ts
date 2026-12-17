import { discoveryFor,referenceFor } from '../../utils/discovery-for'
import { hasReferenceContent,hasAccount } from '../../utils/account-session'
import { pgReferenceRepository } from '../../services/pg-reference'
import { publicResult,resolveDetail } from '../../../shared/site/discovery'
import { isSection } from '../../../shared/site/discovery'
export default defineEventHandler(async event => {
  setResponseHeader(event,'Cache-Control','no-store')
  const q = getQuery(event)
  const value=(v:unknown)=>typeof v==='string'?v:''
  const section=value(q.section)
  if(!isSection(section)) throw createError({statusCode:404,statusMessage:'Page not found'})
  const request={section,publicId:value(q.publicId),slug:value(q.slug),...(q.coursePublicId!==undefined||q.courseSlug!==undefined?{coursePublicId:value(q.coursePublicId),courseSlug:value(q.courseSlug)}:{})}
  if(!hasReferenceContent(event))return discoveryFor(event).detail(request,hasAccount(event))
  // One consistent snapshot: authorization and body resolution cannot race
  // with unpublishing or access changes between separate queries.
  const repository=referenceFor(event)
  if(!repository)throw createError({statusCode:404,statusMessage:'Not found'})
  const referenceRecords=await repository.content()
  const result=resolveDetail(referenceRecords,request,hasAccount(event),true)
  if(result.status!=='found')return result
  const record=referenceRecords.find(r=>r.publicId.toLowerCase()===value(q.publicId).toLowerCase()&&r.publication==='published')
  if(!record)throw createError({statusCode:404,statusMessage:'Page not found'})
  const related=referenceRecords.filter(r=>record.type==='course'?r.coursePublicId===record.publicId:r.type===record.type&&r.publicId!==record.publicId&&r.classification.some(c=>record.classification.includes(c))).map(r=>publicResult(r,referenceRecords,true)).filter(Boolean).slice(0,12)
  const modules=record.modules?.map(m=>({title:m.title,lessons:m.lessons.map(id=>related.find(l=>l?.url.includes('/'+id+'/'))).filter(Boolean)}))||[]
  const siblings=record.type==='lesson'?referenceRecords.filter(r=>r.coursePublicId===record.coursePublicId).map(r=>publicResult(r,referenceRecords,true)).filter(Boolean):[]
  const i=siblings.findIndex(r=>r?.url===result.metadata.url)
  const subject=event.context.skillorSubject
  const registrationAvailable=record.type==='webinar'&&record.eventStatus==='upcoming'&&useRuntimeConfig(event).reviewAuth
  const registered=registrationAvailable&&hasAccount(event)&&typeof subject==='string'?await pgReferenceRepository.registered(record.publicId,subject):false
  return {...result,body:record.body,markdown:record.markdown||'',related,modules,previous:i>0?siblings[i-1]:null,next:i>=0?siblings[i+1]||null:null,download:!!record.download,eventStatus:record.eventStatus||null,registrationAvailable,registered,illustration:record.type==='article'?(record.classification.includes('Finance')?'finance':record.classification.includes('Marketing')?'marketing':null):null}
})
