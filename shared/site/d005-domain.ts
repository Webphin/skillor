import {validateWebinarEvent,validWebinarLink,webinarStatus,type WebinarEvent} from './d005-webinar.ts'
import {isPublicId,isSlug,searchTypes} from './navigation.ts'
import {publicResult,resolveDetail,type DetailRequest,type PublicRecord} from './discovery.ts'
export type Question={id:string;kind:'single'|'multiple';prompt:string;options:string[];correct:number[];explanation:string}|{id:string;kind:'number';prompt:string;answer:number;tolerance:number;explanation:string}
export type PracticeGroup={id:string;stimulus?:string;questions:Question[]}
export type ModuleRecord={key:string;title:string;publication:'published'|'draft'|'archived';lessons:string[]}
export type AttachmentRef={key:string;title:string}
export type AttachmentInfo=AttachmentRef & {filename:string;mime:string;size:number}
export type EditorialDetails={author?:string;reviewer?:string;editorialType?:string;language?:string;difficulty?:string;durationMinutes?:number;outcomes?:string[];audience?:string;prerequisites?:string;exams?:string[];seoTitle?:string;seoDescription?:string}
export type DomainRecord=PublicRecord & {details?:EditorialDetails;event?:WebinarEvent;meetingUrl?:string;recordingUrl?:string;recordingAccess?:'open'|'authenticated';attachments?:AttachmentRef[];media?:AttachmentInfo[];body?:string[];markdown?:string;download?:string;modules?:ModuleRecord[];notes?:string;solution?:string;practice?:PracticeGroup[];moduleKey?:string;moduleOrder?:number;lessonOrder?:number}
const key=(v:unknown)=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(v)
const str=(v:unknown,max=4000)=>typeof v==='string'&&v.trim().length>0&&v.length<=max
export function validatePractice(groups:unknown):asserts groups is PracticeGroup[]{
 if(!Array.isArray(groups)||groups.length>30)throw Error('Invalid practice groups')
 const gids=new Set(),qids=new Set()
 for(const g of groups){if(!g||!key(g.id)||gids.has(g.id)||!Array.isArray(g.questions)||!g.questions.length||g.questions.length>30||(g.stimulus!==undefined&&!str(g.stimulus)))throw Error('Invalid practice group');gids.add(g.id)
 for(const q of g.questions){if(!q||!key(q.id)||qids.has(q.id)||!str(q.prompt)||!str(q.explanation))throw Error('Invalid practice question');qids.add(q.id)
 if(q.kind==='number'){if(!Number.isFinite(q.answer)||!Number.isFinite(q.tolerance)||q.tolerance<0)throw Error('Invalid numeric question')}
 else if(q.kind==='single'||q.kind==='multiple'){if(!Array.isArray(q.options)||q.options.length<2||q.options.length>12||!q.options.every((x:unknown)=>str(x,500))||!Array.isArray(q.correct)||!q.correct.length||new Set(q.correct).size!==q.correct.length||!q.correct.every((i:unknown)=>Number.isInteger(i)&&Number(i)>=0&&Number(i)<q.options.length)||(q.kind==='single'&&q.correct.length!==1))throw Error('Invalid choice question')}
 else throw Error('Unsupported question type')
 }}
}
export function validateDomainPackage(input:unknown):DomainRecord[]{
 if(!Array.isArray(input)||!input.length||input.length>1000)throw Error('Expected a bounded development package')
 const records=input as DomainRecord[], ids=new Set<string>()
 for(const r of records){
 if(!r||typeof r!=='object'||!isPublicId(r.publicId)||r.publicId!==r.publicId.toLowerCase()||ids.has(r.publicId)||!isSlug(r.slug)||!searchTypes.includes(r.type)||r.visibility!=='development'||!['published','draft','archived'].includes(r.publication)||!['open','authenticated'].includes(r.access)||!str(r.title,240)||typeof r.summary!=='string'||r.summary.length>320||!Array.isArray(r.classification)||r.classification.length>50||!r.classification.every(x=>str(x,120))||typeof r.markdown!=='string'||r.markdown.length>200000)throw Error('Invalid development record')
 ids.add(r.publicId)
 if(r.body!==undefined&&(!Array.isArray(r.body)||!r.body.every(x=>str(x,200000))))throw Error('Invalid legacy body')
 if(r.tags!==undefined&&(!Array.isArray(r.tags)||r.tags.length>50||!r.tags.every(x=>str(x,120))))throw Error('Invalid tags')
 if(r.details!==undefined){const d=r.details;if(!d||typeof d!=='object'||Array.isArray(d))throw Error('Invalid details');for(const [k,v] of Object.entries(d)){if(['outcomes','exams'].includes(k)){if(!Array.isArray(v)||v.length>50||!v.every(x=>str(x,500)))throw Error('Invalid details list')}else if(k==='durationMinutes'){if(!Number.isSafeInteger(v)||Number(v)<1||Number(v)>100000)throw Error('Invalid duration')}else if(!['author','reviewer','editorialType','language','difficulty','audience','prerequisites','seoTitle','seoDescription'].includes(k)||!str(v,500))throw Error('Invalid details field')}}
 if(r.type==='lesson'&&(!isPublicId(r.coursePublicId)||!records.some(c=>c.type==='course'&&c.publicId===r.coursePublicId)))throw Error('Lesson without valid course')
 if(r.type!=='lesson'&&r.coursePublicId!==undefined)throw Error('Unexpected course relation')
 if(r.type!=='course'&&r.modules!==undefined)throw Error('Unexpected modules')
 if(r.type!=='webinar'&&r.eventStatus!==undefined)throw Error('Unexpected event status')
 }
 const membership=new Map<string,{course:string;module:ModuleRecord;moduleOrder:number;lessonOrder:number}>()
 for(const c of records.filter(r=>r.type==='course')){
 if(c.access!=='open'||!Array.isArray(c.modules)||!c.modules.length)throw Error('Course overview must be open with ordered modules')
 const keys=new Set()
 for(const [mi,m] of c.modules.entries()){if(!m||!Array.isArray(m.lessons)||!key(m.key)||keys.has(m.key)||!str(m.title,240)||!['published','draft','archived'].includes(m.publication))throw Error('Invalid module');keys.add(m.key)
 for(const [li,id] of m.lessons.entries()){if(!records.some(l=>l.type==='lesson'&&l.coursePublicId===c.publicId&&l.publicId===id)||membership.has(id))throw Error('Invalid or duplicate lesson membership');membership.set(id,{course:c.publicId,module:m,moduleOrder:mi,lessonOrder:li})}
 }
 }
 for(const r of records){if(r.type==='lesson'){const m=membership.get(r.publicId);if(!m||m.course!==r.coursePublicId)throw Error('Lesson must belong to exactly one module')}
 if(r.type==='webinar'){validateWebinarEvent(r.event);if(r.event.reference&&(r.meetingUrl||r.recordingUrl))throw Error('Reference session cannot advertise external meeting or recording');if(r.meetingUrl!==undefined&&!validWebinarLink(r.meetingUrl,'meeting'))throw Error('Invalid webinar meeting URL');if(r.recordingUrl!==undefined&&(!validWebinarLink(r.recordingUrl,'recording')||!['open','authenticated'].includes(r.recordingAccess||'')))throw Error('Invalid webinar recording');}else if(r.event||r.meetingUrl||r.recordingUrl||r.recordingAccess)throw Error('Unexpected webinar fields')
 if(r.attachments!==undefined&&(!Array.isArray(r.attachments)||r.attachments.length>30||r.attachments.some(a=>!a||!key(a.key)||!str(a.title,240))||new Set(r.attachments.map(a=>a.key)).size!==r.attachments.length))throw Error('Invalid attachment references')
 if(r.download!==undefined)throw Error('D005 media must use explicit attachments')
 if(r.practice!==undefined){if(r.type!=='lesson')throw Error('Practice must belong to lesson');validatePractice(r.practice)}
 if(r.notes!==undefined&&(r.type!=='lesson'||!str(r.notes,200000)))throw Error('Invalid notes')
 if(r.solution!==undefined&&(r.type!=='project'||!str(r.solution,200000)))throw Error('Invalid project approach')
 }
 return records
}
export function metadata(records:readonly DomainRecord[]):DomainRecord[]{
 const parents=new Map(records.filter(r=>r.type==='course').map(r=>[r.publicId,r]))
 return records.flatMap(r=>{
  if(r.publication!=='published')return []
  if(r.type==='lesson'){const c=parents.get(r.coursePublicId||'');const mi=c?.modules?.findIndex(m=>m.lessons.includes(r.publicId))??-1;const m=c?.modules?.[mi];if(c?.publication!=='published'||!m||m.publication!=='published')return [];return [{...safeMetadata(r),moduleKey:m.key,moduleOrder:mi,lessonOrder:m.lessons.indexOf(r.publicId)}]}
  return [{...safeMetadata(r),...(r.type==='course'?{modules:r.modules?.filter(m=>m.publication==='published')}: {})}]
 })
}
function safeMetadata(r:DomainRecord):DomainRecord{const {type,publicId,slug,title,summary,classification,publication,visibility,access,coursePublicId,eventStatus,tags}=r;return {type,publicId,slug,title,summary,classification,publication,visibility,access,...(tags?{tags}:{}),...(coursePublicId?{coursePublicId}:{}),...(r.type==='webinar'&&r.event?{eventStatus:webinarStatus(r.event).group,event:r.event}:eventStatus?{eventStatus}:{})}}
export function curriculum(records:readonly DomainRecord[],courseId:string){
 const c=records.find(r=>r.type==='course'&&r.publicId===courseId)
 return (c?.modules||[]).flatMap(m=>{const lessons=m.lessons.map(id=>records.find(r=>r.type==='lesson'&&r.publicId===id&&r.coursePublicId===courseId)).filter((r):r is DomainRecord=>!!r).map(r=>publicResult(r,records,true)).filter((x):x is NonNullable<typeof x>=>!!x);return lessons.length?[{key:m.key,title:m.title,lessons}]:[]})
}
export function detailFrom(records:readonly DomainRecord[],request:DetailRequest,authenticated:boolean){
 const result=resolveDetail(records,request,authenticated,true)
 return result
}
export function practicePrompt(groups:PracticeGroup[]){return groups.map(g=>({id:g.id,stimulus:g.stimulus,questions:g.questions.map(q=>({id:q.id,kind:q.kind,prompt:q.prompt,...(q.kind!=='number'?{options:q.options}:{})}))}))}
export function checkPractice(groups:PracticeGroup[],id:string,response:unknown){
 const q=groups.flatMap(g=>g.questions).find(q=>q.id===id);if(!q)return null
 let correct=false
 if(q.kind==='number'){if(typeof response!=='number'||!Number.isFinite(response))throw Error('Enter a valid number');correct=Math.abs(response-q.answer)<=q.tolerance}
 else {if(!Array.isArray(response)||!response.length||new Set(response).size!==response.length||response.some(v=>!Number.isInteger(v)||v<0||v>=q.options.length)||(q.kind==='single'&&response.length!==1))throw Error('Select valid options');correct=response.length===q.correct.length&&q.correct.every(i=>response.includes(i))}
 return {correct,explanation:q.explanation}
}
