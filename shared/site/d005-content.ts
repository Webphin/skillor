import { publicResult, searchRecords, type PublicRecord, type SearchRequest } from './discovery.ts'
export type Practice = {id:string;kind:'single'|'multiple'|'numeric';prompt:string;stimulus?:string;options?:string[];answer:string[];explanation:string}
export type ContentRecord = PublicRecord & {id?:string; markdown?:string; assetId?:string; practice?:Practice[]; modulePosition?:number; lessonPosition?:number; moduleTitle?:string; language?:string; level?:string; startsAt?:string; endsAt?:string; timeZone?:string; format?:string;publishedAt?:string;cancelled?:boolean;solutionMarkdown?:string;notesMarkdown?:string}
export type ContentModule = {id:string;title:string;publication:PublicRecord['publication'];lessons:ContentRecord[]}
export type ContentPackage = {articles:ContentRecord[];courses:(ContentRecord & {modules:ContentModule[]})[];careers:ContentRecord[];projects:ContentRecord[];webinars:ContentRecord[];resources:ContentRecord[];assets:{id:string;filename:string;mime:string;text:string}[]}
export function webinarState(endsAt:string,now=Date.now()):'upcoming'|'previous'{return Date.parse(endsAt)>now?'upcoming':'previous'}
export function flatten(pkg:ContentPackage):ContentRecord[]{
 const rows:ContentRecord[]=[]
 for(const key of ['articles','careers','projects','webinars','resources'] as const)for(const record of pkg[key])rows.push({...record,...(record.type==='webinar'&&record.endsAt?{eventStatus:record.cancelled?'previous':webinarState(record.endsAt)}:{})})
 for(const course of pkg.courses){const {modules,...record}=course;rows.push(record);if(course.publication!=='published')continue;modules.forEach((m,i)=>{if(m.publication==='published')m.lessons.forEach((lesson,j)=>rows.push({...lesson,coursePublicId:record.publicId,modulePosition:i+1,lessonPosition:j+1,moduleTitle:m.title}))})}
 return rows
}
export function metadata(rows:readonly ContentRecord[]):ContentRecord[]{
 return rows.filter(r=>r.publication==='published'&&r.visibility==='development').map(({type,publicId,slug,title,summary,classification,publication,visibility,access,coursePublicId,modulePosition,lessonPosition,moduleTitle,eventStatus,language,level,format,startsAt,endsAt,timeZone,publishedAt,cancelled})=>({type,publicId,slug,title,summary,classification,publication,visibility,access,coursePublicId,modulePosition,lessonPosition,moduleTitle,eventStatus,language,level,format,startsAt,endsAt,timeZone,publishedAt,cancelled}))
}
export type DirectoryDetail={language?:string;level?:string;format?:string;startsAt?:string;endsAt?:string;timeZone?:string;cancelled?:boolean;eventStatus?:'upcoming'|'previous';lessons?:number;modules?:number}
export function scopedSearch(rows:readonly ContentRecord[],req:SearchRequest){
 const results=searchRecords(rows,req.scope==='learn'?{...req,type:'course'}:req,true)
 const directoryDetails:Record<string,DirectoryDetail>={}
 if(req.scope)for(const item of results.items){const r=rows.find(row=>publicResult(row,rows,true)?.url===item.url);if(!r)continue
  const lessons=rows.filter(l=>l.type==='lesson'&&l.coursePublicId===r.publicId&&l.publication==='published')
  directoryDetails[item.url]={language:r.language,level:r.level,format:r.format,startsAt:r.startsAt,endsAt:r.endsAt,timeZone:r.timeZone,cancelled:r.cancelled,eventStatus:r.eventStatus,...(r.type==='course'?{lessons:lessons.length,modules:new Set(lessons.map(l=>l.modulePosition)).size}:{})}
 }
 return {...results,directoryDetails}
}
export function practiceQuestions(items:Practice[]=[]){return items.map(({id,kind,prompt,stimulus,options})=>({id,kind,prompt,stimulus,options}))}
export function checkPractice(items:Practice[],questionId:string,response:unknown){
 const q=items.find(x=>x.id===questionId);if(!q||!Array.isArray(response)||response.length<1||response.length>20||!response.every(v=>typeof v==='string'&&v.length<=100))return null
 const given=[...new Set(response as string[])];if(given.length!==response.length)return null
 if(q.kind==='numeric'&&(given.length!==1||!given[0]||!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(given[0])||!Number.isFinite(Number(given[0]))))return null
 if(q.kind!=='numeric'&&(!q.options||given.some(v=>!/^\d+$/.test(v)||String(Number(v))!==v||Number(v)>=q.options!.length)||q.kind==='single'&&given.length!==1))return null
 const correct=q.kind==='numeric'?Number(given[0])===Number(q.answer[0]):given.length===q.answer.length&&given.every(v=>q.answer.includes(v))
 return {correct,explanation:q.explanation}
}
export function detailPayload(rows:ContentRecord[],record:ContentRecord,authenticated:boolean){
 const publicItems=(items:ContentRecord[])=>items.map(r=>publicResult(r,rows,true)).filter((r):r is NonNullable<typeof r>=>r!==null)
 const courseId=record.type==='course'?record.publicId:record.coursePublicId
 const lessons=rows.filter(r=>r.type==='lesson'&&r.coursePublicId===courseId).sort((a,b)=>(a.modulePosition??0)-(b.modulePosition??0)||(a.lessonPosition??0)-(b.lessonPosition??0))
 const siblings=publicItems(lessons)
 const i=lessons.findIndex(r=>r.publicId===record.publicId)
 const modules=[...new Set(lessons.map(r=>r.modulePosition))].map(position=>({title:lessons.find(r=>r.modulePosition===position)?.moduleTitle||'Module',lessons:publicItems(lessons.filter(r=>r.modulePosition===position))}))
 const same=rows.filter(r=>r.type===record.type&&r.publicId!==record.publicId)
 const related=publicItems(same.sort((a,b)=>Number(b.classification.some(c=>record.classification.includes(c)))-Number(a.classification.some(c=>record.classification.includes(c)))||(b.publishedAt||'').localeCompare(a.publishedAt||''))).slice(0,4)
 return {markdown:record.markdown||'',body:[] as string[],related,modules,previous:i>0?siblings[i-1]||null:null,next:i>=0?siblings[i+1]||null:null,download:!!record.assetId,eventStatus:record.eventStatus||null,startsAt:record.startsAt||null,endsAt:record.endsAt||null,timeZone:record.timeZone||null,language:record.language||null,level:record.level||null,format:record.format||null,cancelled:!!record.cancelled,hasSolution:!!record.solutionMarkdown,solutionMarkdown:authenticated?record.solutionMarkdown||'':'',notesMarkdown:record.notesMarkdown||'',hasPractice:!!record.practice?.length,questions:authenticated?practiceQuestions(record.practice):[],illustration:record.type==='article'?(record.classification.includes('Finance')?'finance':record.classification.includes('Marketing')?'marketing':null):null}
}
