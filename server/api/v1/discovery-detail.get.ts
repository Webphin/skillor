import {discoveryFor,referenceFor} from '../../utils/discovery-for'
import {hasReferenceContent,hasAccount} from '../../utils/account-session'
import {pgReferenceRepository} from '../../services/pg-reference'
import {publicResult} from '../../../shared/site/discovery'
import {webinarStatus} from '../../../shared/site/d005-webinar'
import {curriculum,practicePrompt} from '../../../shared/site/d005-domain'
import {sections,type SectionKey} from '../../../shared/site/navigation'
export default defineEventHandler(async event=>{
 setResponseHeader(event,'Cache-Control','private, no-store')
 const q=getQuery(event),value=(v:unknown)=>typeof v==='string'?v:'',section=value(q.section)
 if(!sections.some(s=>s.key===section))throw createError({statusCode:404,statusMessage:'Page not found'})
 const request={section:section as SectionKey,publicId:value(q.publicId),slug:value(q.slug),...(q.coursePublicId!==undefined||q.courseSlug!==undefined?{coursePublicId:value(q.coursePublicId),courseSlug:value(q.courseSlug)}:{})}
 const authenticated=hasAccount(event)
 if(!hasReferenceContent(event))return discoveryFor(event).detail(request,authenticated)
 const {records,result,record}=await referenceFor(event)!.selected(request,authenticated)
 if(result.status!=='found'||!record)return result
 const courseId=record.type==='course'?record.publicId:record.coursePublicId
 const modules=courseId?curriculum(records,courseId):[]
 const ordered=modules.flatMap(m=>m.lessons)
 const i=ordered.findIndex(r=>r.url===result.metadata.url)
 const related=records.filter(r=>r.type===record.type&&r.publicId!==record.publicId).sort((a,b)=>Number(b.classification.some(c=>record.classification.includes(c)))-Number(a.classification.some(c=>record.classification.includes(c)))||a.title.localeCompare(b.title)).map(r=>publicResult(r,records,true)).filter(Boolean).slice(0,6)
 const subject=event.context.skillorSubject
 const eventInfo=record.type==='webinar'&&record.event?{state:record.event.state,startAt:record.event.startAt,endAt:record.event.endAt,timeZone:record.event.timeZone,reference:record.event.reference,...webinarStatus(record.event)}:null
 const registrationAvailable=!!eventInfo?.register&&useRuntimeConfig(event).reviewAuth
 const registered=registrationAvailable&&authenticated&&typeof subject==='string'?await pgReferenceRepository.registered(record.publicId,subject):false
 return {...result,details:record.details||{},recordingRequiresAccount:record.recordingAccess!=='open',body:record.body||[],markdown:record.markdown||'',notes:record.notes||'',solution:record.solution||'',related,modules,previous:i>0?ordered[i-1]:null,next:i>=0?ordered[i+1]||null:null,download:!!record.media?.length,attachments:record.media||[],eventStatus:eventInfo?.group||record.eventStatus||null,eventInfo,canJoin:!!(eventInfo?.join&&registered&&record.meetingUrl),hasRecording:!!(eventInfo?.state==='completed'&&record.recordingUrl),registrationAvailable,registered,hasPractice:!!record.practice?.length,practice:authenticated&&record.practice?practicePrompt(record.practice):[],illustration:record.type==='article'?(record.classification.includes('Finance')?'finance':record.classification.includes('Marketing')?'marketing':null):null}
})
