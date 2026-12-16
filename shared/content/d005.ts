// D005 logical domain foundation. Physical persistence and migrations belong to D012.
import { contentPath, lessonPath, isPublicId, isSlug } from '../site/navigation.ts'
export type Publication = 'draft' | 'published' | 'archived'
export type Visibility = 'development' | 'reviewed'
export type ContentAccess = 'open' | 'authenticated'
export type Domain = 'article' | 'course' | 'career' | 'project' | 'webinar' | 'resource'
export type Identity = { id:string; publicId:string; slug:string; title:string }
export type PublicationFields = { publication:Publication; visibility:Visibility; publishedAt:string|null }
export type Classification<D extends Domain> = { id:string; domain:D; name:string; parentId?:string }
export type Common<D extends Domain> = Identity & PublicationFields & {
 kind:D; summary:string; categoryIds:readonly string[]; tags:readonly string[]
}
export type MediaReference = { assetId:string; label:string }
export type Article = Common<'article'> & { markdown:string; author?:string; cover?:MediaReference }
export type Course = Common<'course'> & { introduction?:string; language?:string; difficulty?:string; modules:readonly Module[] }
export type Module = PublicationFields & { id:string; courseId:string; title:string; order:number; lessons:readonly Lesson[] }
export type Lesson = Identity & PublicationFields & { moduleId:string; order:number; access:ContentAccess; markdown?:string; video?:MediaReference; attachments?:readonly MediaReference[] }
export type Career = Common<'career'> & { markdown:string }
export type Project = Common<'project'> & { markdown:string; files?:readonly MediaReference[]; approach?:string }
export type Webinar = Common<'webinar'> & { startsAt:string; endsAt:string; registrationOpen:boolean; recording?:MediaReference; meetingUrl?:string }
export type Resource = Common<'resource'> & { description:string; files:readonly MediaReference[] }
export type Content = Article|Course|Career|Project|Webinar|Resource
const uuid7=/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const key=(v:string)=>v.toLowerCase()
export function validateIdentity(record:Identity) {
 if(!uuid7.test(record.id)||!isPublicId(record.publicId)||!isSlug(record.slug)||!record.title.trim())throw Error('Invalid content identity')
}
export function validateClassification<D extends Domain>(record:Common<D>, categories:readonly Classification<D>[]) {
 const byId=new Map(categories.map(c=>[key(c.id),c]))
 if(byId.size!==categories.length)throw Error('Duplicate classification')
 for(const c of categories){
  if(c.domain!==record.kind||!uuid7.test(c.id)||!c.name.trim())throw Error('Invalid classification')
  let parent=c.parentId;const visited=new Set([key(c.id)])
  while(parent){const id=key(parent);const p=byId.get(id);if(!p||visited.has(id))throw Error('Invalid classification hierarchy');visited.add(id);parent=p.parentId}
 }
 if(new Set(record.categoryIds.map(key)).size!==record.categoryIds.length||record.categoryIds.some(id=>!byId.has(key(id))))throw Error('Invalid category membership')
}
export function visible(record:PublicationFields,development=false) {
 return record.publication==='published' && (record.visibility==='reviewed'||development&&record.visibility==='development')
}
export function validatePublication(record:PublicationFields) {
 if(!['draft','published','archived'].includes(record.publication)||!['development','reviewed'].includes(record.visibility))throw Error('Invalid publication state')
 if(record.publication==='published'&&(!record.publishedAt||!Number.isFinite(Date.parse(record.publishedAt))))throw Error('Publication requires valid date')
}
export function assertSameIdentity(before:Identity,after:Identity) {
 if(key(before.id)!==key(after.id)||key(before.publicId)!==key(after.publicId))throw Error('Permanent identities cannot change')
}
const ordered=<T extends {order:number}>(items:readonly T[])=>[...items].sort((a,b)=>a.order-b.order)
function checkOrder(items:readonly {order:number}[]) {
 if(items.some(i=>!Number.isSafeInteger(i.order)||i.order<1)||new Set(items.map(i=>i.order)).size!==items.length)throw Error('Invalid or duplicate order')
}
export function validateCourse(course:Course) {
 validateIdentity(course);validatePublication(course)
 const internal=new Set([key(course.id)]),publicIds=new Set([key(course.publicId)])
 const add=(set:Set<string>,id:string)=>{const k=key(id);if(set.has(k))throw Error('Duplicate identity');set.add(k)}
 checkOrder(course.modules)
 for(const m of course.modules){
  if(!uuid7.test(m.id)||key(m.courseId)!==key(course.id)||!m.title.trim())throw Error('Invalid module')
  validatePublication(m);add(internal,m.id);checkOrder(m.lessons)
  for(const l of m.lessons){
   validateIdentity(l);validatePublication(l)
   if(key(l.moduleId)!==key(m.id)||!['open','authenticated'].includes(l.access))throw Error('Invalid lesson membership or access')
   add(internal,l.id);add(publicIds,l.publicId)
  }
 }
 if(course.publication==='published'&&!curriculum(course,course.visibility==='development').some(m=>m.lessons.length))throw Error('Published course requires at least one visible lesson')
}
// Open curriculum discovery returns metadata, never body, practice or media.
export function curriculum(course:Course,development=false) {
 if(!visible(course,development))return []
 return ordered(course.modules).filter(m=>visible(m,development)).map(m=>({title:m.title,lessons:ordered(m.lessons).filter(l=>visible(l,development)).map(l=>({
  publicId:l.publicId,title:l.title,url:lessonPath(course.publicId,course.slug,l.publicId,l.slug),access:l.access
 }))})).filter(m=>m.lessons.length)
}
export function classroom(course:Course,lessonId:string,authenticated:boolean,development=false) {
 const modules=curriculum(course,development),lessons=modules.flatMap(m=>m.lessons)
 const index=lessons.findIndex(l=>key(l.publicId)===key(lessonId))
 if(index<0)return {status:'not-found' as const}
 const item=lessons[index]!
 if(item.access==='authenticated'&&!authenticated)return {status:'sign-in' as const,returnTo:item.url}
 const lesson=course.modules.flatMap(m=>m.lessons).find(l=>key(l.publicId)===key(item.publicId))!
 return {status:'ready' as const,lesson,previous:lessons[index-1]??null,next:lessons[index+1]??null,modules}
}
const sections={article:'articles',course:'learn',career:'careers',project:'projects',webinar:'webinars',resource:'resources'} as const
export function suggestions(current:Content,records:readonly Content[],development=false,limit=4) {
 if(!Number.isSafeInteger(limit)||limit<0||limit>20)throw Error('Invalid suggestion limit')
 const categories=new Set(current.categoryIds.map(key)),tags=new Set(current.tags.map(x=>x.toLowerCase()))
 const score=(r:Content)=>r.categoryIds.filter(x=>categories.has(key(x))).length*2+r.tags.filter(x=>tags.has(x.toLowerCase())).length
 return records.filter(r=>r.kind===current.kind&&key(r.id)!==key(current.id)&&visible(r,development)).sort((a,b)=>score(b)-score(a)||Date.parse(b.publishedAt!)-Date.parse(a.publishedAt!)||a.publicId.localeCompare(b.publicId)).slice(0,limit).map(r=>({title:r.title,summary:r.summary,url:contentPath(sections[r.kind],r.publicId,r.slug)}))
}
