import { classify } from './editorial.ts'
// D004 public discovery and URL contracts. The later persistence adapter owns
// authoritative record retrieval. This module never exposes protected bodies.
import { boundedQuery, contentPath, isPublicId, isSlug, lessonPath, searchTypes } from './navigation.ts'

import type { SearchType, SectionKey } from '../../types/navigation.ts'
import type { PublicRecord, SearchRequest, PublicResult, DetailRequest, SearchPage, DetailResolution } from '../../types/discovery.ts'
const sectionByType: Record<SearchType, SectionKey> = {
  course:'learn', lesson:'learn', article:'articles', career:'careers',
  project:'projects', webinar:'webinars', resource:'resources'
}
const isType = (v: unknown): v is SearchType => typeof v === 'string' && (searchTypes as readonly string[]).includes(v)
const isSection = (v: unknown): v is SectionKey => typeof v === 'string' && Object.values(sectionByType).includes(v as SectionKey)
export const PAGE_SIZE = 20
export function normalizeSearch(input: Record<string, unknown>, scope: SectionKey | '' = ''): SearchRequest {
  if (scope && !isSection(scope)) throw Error('Invalid scope')
  const type = isType(input.type) && (!scope || sectionByType[input.type]===scope) ? input.type : ''
  const page = typeof input.page==='string' && /^[1-9][0-9]{0,3}$/.test(input.page) ? Math.min(Number(input.page),100) : 1
  const category=typeof input.category==='string'?input.category.trim().slice(0,120):''
  const eventStatus=scope==='webinars'&&(input.eventStatus==='upcoming'||input.eventStatus==='previous')?input.eventStatus:undefined
  return { ...(scope === 'articles' && (input.order === 'az' || input.order === 'oldest') ? { order: input.order } : {}), q:boundedQuery(input.q), type, scope, page,...(category?{category}:{}),...(eventStatus?{eventStatus}:{}) }
}
export function discoverable(r: PublicRecord, allowDevelopment=false): boolean {
  return r.publication==='published' && (r.visibility==='reviewed'||allowDevelopment&&r.visibility==='development') && isType(r.type) &&
    isPublicId(r.publicId) && isSlug(r.slug) && typeof r.title==='string' && r.title.trim().length>0
}
function parentOf(r: PublicRecord, records: readonly PublicRecord[], allowDevelopment=false) {
  const id=r.coursePublicId
  if (!isPublicId(id)) return undefined
  return records.find(p=>p.type==='course' && p.publicId.toLowerCase()===id.toLowerCase() && discoverable(p,allowDevelopment))
}
function projectRecord(record: PublicRecord, parent?: PublicRecord): PublicResult | null {
  let url: string
  if (record.type === 'lesson') {
    if (!parent) return null
    url = lessonPath(parent.publicId, parent.slug, record.publicId, record.slug)
  } else {
    url = contentPath(sectionByType[record.type], record.publicId, record.slug)
  }
  return { type: record.type, title: record.title.slice(0, 240), summary: record.summary.slice(0, 320), url }
}

export function publicResult(record: PublicRecord, records: readonly PublicRecord[], allowDevelopment = false): PublicResult | null {
  if (!discoverable(record, allowDevelopment)) return null
  return projectRecord(record, record.type === 'lesson' ? parentOf(record, records, allowDevelopment) : undefined)
}

export function searchRecords(records: readonly PublicRecord[], req: SearchRequest, allowDevelopment = false): SearchPage {
  const q = req.q.toLowerCase()
  const published = records.filter(record => discoverable(record, allowDevelopment))
  // Build the published parent index once, including courses outside the requested scope.
  const parents = new Map<string, PublicRecord>()
  for (const record of published) {
    const key = record.publicId.toLowerCase()
    if (record.type === 'course' && !parents.has(key)) parents.set(key, record)
  }

  const categories = new Set<string>()
  const results: PublicResult[] = []
  for (const record of published) {
    if ((req.scope && sectionByType[record.type] !== req.scope) || (req.type && req.type !== record.type)) continue
    const parent = record.type === 'lesson' && isPublicId(record.coursePublicId)
      ? parents.get(record.coursePublicId.toLowerCase())
      : undefined
    // A lesson without a discoverable parent is neither a result nor a facet source.
    if (record.type === 'lesson' && !parent) continue
    const facets = record.type === 'article' ? classify(record.classification).subjects : record.classification
    for (const category of facets) categories.add(category)
    if (req.category && !facets.includes(req.category)) continue
    if (req.eventStatus && record.eventStatus !== req.eventStatus) continue
    if (q && ![record.title, record.summary, ...record.classification].some(value => value.toLowerCase().includes(q))) continue
    const result = projectRecord(record, parent)
    if (result) results.push(result)
  }

  if (req.scope === 'articles') {
    const times = new Map(published.map(row => [row.publicId, Date.parse(row.publishedAt || '') || 0]))
    const date = (item: PublicResult) => times.get(item.url.split('/')[2] || '') || 0
    results.sort((a, b) => {
      const first = date(a), second = date(b)
      if (req.order !== 'az' && first !== second) {
        if (!first || !second) return first ? -1 : 1
        return req.order === 'oldest' ? first - second : second - first
      }
      return req.order === 'az' ? a.title.localeCompare(b.title) || a.url.localeCompare(b.url) : a.url.localeCompare(b.url)
    })
  } else results.sort((a, b) => Number(b.title.toLowerCase().includes(q)) - Number(a.title.toLowerCase().includes(q)) || a.title.localeCompare(b.title) || a.url.localeCompare(b.url))
  const lastPage = Math.max(1, Math.ceil(results.length / PAGE_SIZE))
  const page = Math.min(Number.isInteger(req.page) && req.page > 0 ? req.page : 1, lastPage)
  const start = (page - 1) * PAGE_SIZE
  return { items: results.slice(start, start + PAGE_SIZE), total: results.length, page, pageSize: PAGE_SIZE, categories: [...categories].sort() }
}
export function resolveDetail(records: readonly PublicRecord[], req: DetailRequest, authenticated=false, allowDevelopment=false): DetailResolution {
  const missing={status:'not-found' as const}
  if(!isSection(req.section)||!isPublicId(req.publicId)||!isSlug(req.slug))return missing
  const nested=req.coursePublicId!==undefined||req.courseSlug!==undefined
  if(nested&&(req.section!=='learn'||!isPublicId(req.coursePublicId)||!isSlug(req.courseSlug)))return missing
  const r=records.find(item=>discoverable(item,allowDevelopment)&&sectionByType[item.type]===req.section&&
    item.publicId.toLowerCase()===req.publicId.toLowerCase()&&(nested?item.type==='lesson':item.type!=='lesson'))
  if(!r)return missing
  const result=publicResult(r,records,allowDevelopment)
  if(!result)return missing
  const parent=r.type==='lesson'?parentOf(r,records,allowDevelopment):undefined
  if(nested&&(!parent||parent.publicId.toLowerCase()!==req.coursePublicId?.toLowerCase()))return missing
  const protectedContent=r.access==='authenticated'||parent?.access==='authenticated'
  const requested=nested?'/learn/'+req.coursePublicId+'/'+req.courseSlug+'/lessons/'+req.publicId+'/'+req.slug:'/'+req.section+'/'+req.publicId+'/'+req.slug
  if(protectedContent&&!authenticated)return {status:'sign-in' as const,returnTo:result.url}
  if(requested!==result.url)return {status:'redirect' as const,location:result.url}
  const sectionLabel=({learn:'Learn',articles:'Articles',careers:'Careers',projects:'Projects',webinars:'Webinars',resources:'Resources'} as const)[req.section]
  const breadcrumbs=[{label:'Home',to:'/'},{label:sectionLabel,to:'/'+req.section},...(parent?[{label:parent.title,to:contentPath('learn',parent.publicId,parent.slug)}]:[]),{label:result.title}]
  return {status:'found' as const,metadata:result,breadcrumbs}
}
