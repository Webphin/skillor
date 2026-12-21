import { discoverable, publicResult, searchRecords } from './discovery.ts'
import { sections } from './navigation.ts'
import { d005Limits as limits } from './d005-limits.ts'
import type { SearchRequest, DirectoryDetail, ScopedSearchPage, ReviewDetailPayload, WebinarStatus, PublicResult } from '../../types/discovery.ts'
import type { PracticeQuestion, PracticeFeedback } from '../../types/practice.ts'
import type { ContentRecord, ContentPackage, PracticeDefinition } from '../../types/server/content.ts'
export function webinarState(endsAt:string,now=Date.now()):WebinarStatus{return Date.parse(endsAt)>now?'upcoming':'previous'}
export function flatten(pkg:ContentPackage):ContentRecord[]{
 const rows:ContentRecord[]=[]
 for(const key of ['articles','careers','projects','webinars','resources'] as const)for(const record of pkg[key])rows.push({...record,...(record.type==='webinar'&&record.endsAt?{eventStatus:record.cancelled?'previous':webinarState(record.endsAt)}:{})})
 for(const course of pkg.courses){const {modules,...record}=course;rows.push(record);if(course.publication!=='published')continue;modules.forEach((m,i)=>{if(m.publication==='published')m.lessons.forEach((lesson,j)=>rows.push({...lesson,coursePublicId:record.publicId,modulePosition:i+1,lessonPosition:j+1,moduleTitle:m.title}))})}
 return rows
}
import { classify, duration } from './editorial.ts'

function byline(row: ContentRecord): DirectoryDetail {
  return {
    subjects: [...new Set(classify(row.classification).subjects)],
    date: row.publishedAt,
    minutes: row.markdown ? duration(row.markdown) : row.minutes,
  }
}

export function metadata(rows:readonly ContentRecord[]):ContentRecord[]{
 return rows.filter(r=>r.publication==='published'&&r.visibility==='development').map(({markdown,type,publicId,slug,title,summary,classification,publication,visibility,access,coursePublicId,modulePosition,lessonPosition,moduleTitle,eventStatus,language,level,format,startsAt,endsAt,timeZone,publishedAt,cancelled})=>({...(type === 'article' && access === 'open' && markdown ? {minutes:duration(markdown)} : {}),type,publicId,slug,title,summary,classification,publication,visibility,access,coursePublicId,modulePosition,lessonPosition,moduleTitle,eventStatus,language,level,format,startsAt,endsAt,timeZone,publishedAt,cancelled}))
}
/** D006 homepage selection: at most one eligible record per independent system.
 * Prefer upcoming sessions, then recent publication. Stable UUIDs break ties.
 * Never include lesson bodies, asset URLs, practice definitions or cancelled events.
 */
export function featuredRecords(rows: readonly ContentRecord[]): PublicResult[] {
  const result: PublicResult[] = []
  const publicationTime = (record: ContentRecord) => {
    const value = Date.parse(record.publishedAt ?? '')
    return Number.isFinite(value) ? value : Number.NEGATIVE_INFINITY
  }
  const rank = (record: ContentRecord) => record.type === 'webinar' && record.eventStatus === 'upcoming' ? 1 : 0
  for (const section of sections) {
    const candidates = rows.filter(record =>
      record.type === section.type && discoverable(record, true) && !(record.type === 'webinar' && record.cancelled)
    )
    candidates.sort((a, b) => rank(b) - rank(a) || publicationTime(b) - publicationTime(a) || a.publicId.localeCompare(b.publicId))
    const selected = candidates[0]
    if (selected) {
      const item = publicResult(selected, rows, true)
      if (item) result.push(item)
    }
  }
  return result
}

export function scopedSearch(rows: readonly ContentRecord[], req: SearchRequest): ScopedSearchPage {
  const results = searchRecords(rows, req.scope === 'courses' ? { ...req, type: 'course' } : req, true)
  const directoryDetails: Record<string, DirectoryDetail> = {}
  if (!req.scope || !results.items.length) return { ...results, directoryDetails }

  const wanted = new Set(results.items.map(item => item.url))
  const itemTypes = new Set(results.items.map(item => item.type))
  const byUrl = new Map<string, ContentRecord>()
  for (const row of rows) {
    if (!itemTypes.has(row.type)) continue
    const result = publicResult(row, rows, true)
    if (result && wanted.has(result.url) && !byUrl.has(result.url)) byUrl.set(result.url, row)
  }
  const courseLessons = new Map<string, ContentRecord[]>()
  if (itemTypes.has('course')) {
    for (const row of rows) {
      if (row.type !== 'lesson' || !row.coursePublicId || !discoverable(row, true)) continue
      const key = row.coursePublicId.toLowerCase()
      const group = courseLessons.get(key)
      if (group) group.push(row)
      else courseLessons.set(key, [row])
    }
  }
  for (const item of results.items) {
    const row = byUrl.get(item.url)
    if (!row) continue
    const lessons = row.type === 'course' ? courseLessons.get(row.publicId.toLowerCase()) ?? [] : []
    directoryDetails[item.url] = {
      ...(row.type === 'article' ? byline(row) : { subjects: [...row.classification] }),
      language: row.language,
      level: row.level,
      format: row.format,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      timeZone: row.timeZone,
      cancelled: row.cancelled,
      eventStatus: row.eventStatus,
      ...(row.type === 'course' ? { lessons: lessons.length, modules: new Set(lessons.map(lesson => lesson.modulePosition)).size } : {}),
    }
  }
  return { ...results, directoryDetails }
}
export function practiceQuestions(items:PracticeDefinition[]=[]):PracticeQuestion[]{return items.map(({id,kind,prompt,stimulus,options})=>({id,kind,prompt,stimulus,options}))}
export function checkPractice(items:PracticeDefinition[],questionId:string,response:unknown):PracticeFeedback|null{
 const q=items.find(x=>x.id===questionId);if(!q||!Array.isArray(response)||response.length<1||response.length>limits.answerCount||!response.every(v=>typeof v==='string'&&v.length<=limits.answerLength))return null
 const given=[...new Set(response as string[])];if(given.length!==response.length)return null
 if(q.kind==='numeric'&&(given.length!==1||!given[0]||!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(given[0])||!Number.isFinite(Number(given[0]))))return null
 const optionCount=q.options?.length??0
 if(q.kind!=='numeric'&&(!optionCount||given.some(v=>!/^\d+$/.test(v)||String(Number(v))!==v||Number(v)>=optionCount)||q.kind==='single'&&given.length!==1))return null
 const correct=q.kind==='numeric'?Number(given[0])===Number(q.answer[0]):given.length===q.answer.length&&given.every(v=>q.answer.includes(v))
 return {correct,explanation:q.explanation}
}
export function detailPayload(rows:ContentRecord[],record:ContentRecord,authenticated:boolean):ReviewDetailPayload{
 const publicItems=(items:ContentRecord[])=>items.map(r=>publicResult(r,rows,true)).filter((r):r is NonNullable<typeof r>=>r!==null)
 const courseId=record.type==='course'?record.publicId:record.coursePublicId
 const lessons=rows.filter(r=>r.type==='lesson'&&r.coursePublicId===courseId).sort((a,b)=>(a.modulePosition??0)-(b.modulePosition??0)||(a.lessonPosition??0)-(b.lessonPosition??0))
 const siblings=publicItems(lessons)
 const currentUrl=publicResult(record,rows,true)?.url
 const i=currentUrl?siblings.findIndex(r=>r.url===currentUrl):-1
 const modules=[...new Set(lessons.map(r=>r.modulePosition))].map(position=>({title:lessons.find(r=>r.modulePosition===position)?.moduleTitle||'Module',lessons:publicItems(lessons.filter(r=>r.modulePosition===position))}))
 const same=rows.filter(r=>r.type===record.type&&r.publicId!==record.publicId &&
   (record.type !== 'article' || (discoverable(r,true) &&
    classify(r.classification).subjects.some(subject => record.classification.includes(subject)))))
 const relevance = (candidate: ContentRecord) => candidate.classification.reduce((score, label) =>
   score + (record.classification.includes(label) ? (label.startsWith('child:') ? 4 : label.startsWith('tag:') ? 2 : label.startsWith('format:') ? 0 : 3) : 0), 0)
 const related=publicItems(same.sort((a,b)=>relevance(b)-relevance(a)||(b.publishedAt||'').localeCompare(a.publishedAt||'')||a.publicId.localeCompare(b.publicId))).slice(0,record.type==='article'?3:4)
 const suggestions: Record<string, DirectoryDetail> = {}
 if (record.type === 'article') {
   for (const candidate of same) {
     const link = publicResult(candidate, rows, true)
     if (link && related.some(item => item.url === link.url)) suggestions[link.url] = byline(candidate)
   }
 }
 return {...(record.type === 'article' ? { editorial: byline(record), taxonomy: classify(record.classification), suggestions } : {}),markdown:record.markdown||'',body:[] as string[],related,modules,previous:i>0?siblings[i-1]||null:null,next:i>=0?siblings[i+1]||null:null,download:!!record.assetId,eventStatus:record.eventStatus||null,startsAt:record.startsAt||null,endsAt:record.endsAt||null,timeZone:record.timeZone||null,language:record.language||null,level:record.level||null,format:record.format||null,cancelled:!!record.cancelled,hasSolution:!!record.solutionMarkdown,solutionMarkdown:authenticated?record.solutionMarkdown||'':'',notesMarkdown:record.notesMarkdown||'',hasPractice:!!record.practice?.length,questions:authenticated?practiceQuestions(record.practice):[],illustration:record.type==='article'?(record.classification.includes('Finance')?'finance':record.classification.includes('Marketing')?'marketing':null):null}
}
