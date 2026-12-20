// Isolated D005 development adapter. No production or D004 table access.
import { prisma } from '../utils/db'
import { reviewTargetConfirmed } from '../../shared/site/auth-review'
import {resolveDetail} from '../../shared/site/discovery'
import {eligiblePublishedAsset} from '../../shared/site/article-access'
import {articleReadingMinutes} from '../../shared/site/article-reading'
import {scopedSearch,featuredRecords} from '../../shared/site/d005-content'
import {d005Limits as limits} from '../../shared/site/d005-limits'
import type { DatabaseClient, ContentDetailRow } from '../../types/server/database.ts'
import type { ContentRecord, DownloadableAsset } from '../../types/server/content.ts'
import type { DetailRequest, SearchRequest } from '../../types/discovery.ts'
import type { ReviewSelection } from '../../types/server/discovery.ts'
import type { WebinarRegistrationResponse } from '../../types/account.ts'
function guard(){if(!reviewTargetConfirmed(process.env))throw createError({statusCode:503,statusMessage:'Development target not verified'})}
const tables=['article','course','career','project','webinar','resource','lesson'] as const
async function list(db:DatabaseClient):Promise<ContentRecord[]> {
 const records=await db.$queryRaw<ContentRecord[]>`SELECT type,public_id::text AS "publicId",slug,title,summary,classification,publication,visibility,access,course_public_id::text AS "coursePublicId",module_position AS "modulePosition",lesson_position AS "lessonPosition",module_title AS "moduleTitle",event_status AS "eventStatus",published_at::text AS "publishedAt",language,level,format,starts_at AS "startsAt",ends_at AS "endsAt",time_zone AS "timeZone",cancelled FROM skillor_d005_review.discovery ORDER BY public_id LIMIT ${limits.records+1}`
 if(records.length>limits.records)throw createError({statusCode:503,statusMessage:'Reference dataset limit exceeded'})
 return records
}
async function body(db:DatabaseClient,type:ContentRecord['type'],id:string){
 if(!tables.includes(type))return null
 // Table and column identifiers selected exclusively from fixed code; the identity is bound.
 const extra=type==='course'?',language,level':type==='lesson'?',practice,notes_markdown AS "notesMarkdown"':type==='project'?',practice,solution_markdown AS "solutionMarkdown"':type==='webinar'?',starts_at::text AS "startsAt",ends_at::text AS "endsAt",time_zone AS "timeZone",cancelled':type==='resource'?',format':''
 const rows=await db.$queryRawUnsafe<ContentDetailRow[]>('SELECT markdown,asset_id::text AS "assetId"'+extra+' FROM skillor_d005_review.'+type+' WHERE public_id=$1::uuid AND publication=\'published\'',id)
 return rows[0]||null
}
export const d005Postgres={
 async search(request:SearchRequest){
  guard()
  if(request.scope!=='articles')return scopedSearch(await list(prisma),request)
  // Keep the public discovery view metadata-only. Fetch bodies only for the
  // selected page of open, published articles, then return the duration alone.
  return prisma.$transaction(async tx=>{
   const result=scopedSearch(await list(tx),request)
   const ids=result.items.filter(item=>item.type==='article').map(item=>item.url.split('/')[2])
   if(!ids.length)return result
   const articles=await tx.$queryRaw<Pick<ContentRecord,'publicId'|'markdown'>[]>`
     SELECT public_id::text AS "publicId", markdown
     FROM skillor_d005_review.article
     WHERE publication='published' AND visibility='development' AND access='open'
       AND public_id::text IN (SELECT jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb))
   `
   const byId=new Map(articles.map(article=>[article.publicId,article.markdown]))
   for(const item of result.items){
    const markdown=byId.get(item.url.split('/')[2]??'')
    const details=result.directoryDetails[item.url]
    if(details&&markdown?.trim())details.readingMinutes=articleReadingMinutes(markdown)
   }
   return result
  },{isolationLevel:'RepeatableRead'})
 },
 async featured(){
  guard()
  // One bounded metadata-only query. DISTINCT ON elects a single candidate for
  // each independent system rather than transferring the full discovery view.
  const rows=await prisma.$queryRaw<ContentRecord[]>`SELECT DISTINCT ON (type)
    type,public_id::text AS "publicId",slug,title,summary,classification,publication,visibility,access,
    event_status AS "eventStatus",published_at::text AS "publishedAt",cancelled
    FROM skillor_d005_review.discovery
    WHERE type IN ('article','course','career','project','webinar','resource')
      AND publication='published' AND visibility='development'
      AND (type<>'webinar' OR NOT cancelled)
      AND public_id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      AND length(slug)<=160 AND btrim(title)<>''
    ORDER BY type, CASE WHEN type='webinar' AND event_status='upcoming' THEN 0 ELSE 1 END,
      published_at DESC NULLS LAST, public_id
    LIMIT 6`
  return featuredRecords(rows)
 },
 async detail(){guard();return list(prisma)},
 async select(request:DetailRequest,authenticated:boolean):Promise<ReviewSelection>{
  guard()
  return prisma.$transaction(async tx=>{
   const rows=await list(tx),result=resolveDetail(rows,request,authenticated,true)
   if(result.status!=='found')return {result,list:rows,record:null}
   const meta=rows.find(r=>r.publicId===request.publicId.toLowerCase())
   const content=meta?await body(tx,meta.type,meta.publicId):null
   return {result,list:rows,record:meta&&content?{...meta,...content,assetId:content.assetId||undefined}:null}
  },{isolationLevel:'RepeatableRead'})
 },
 async downloadable(id:string){
  guard();return prisma.$transaction(async tx=>{
   const rows=await list(tx),record=rows.find(r=>r.publicId===id)
   if(!record||!eligiblePublishedAsset(record))return null
   const content=await body(tx,record.type,id);if(!content?.assetId)return null
   const assets=await tx.$queryRaw<DownloadableAsset[]>`SELECT filename,mime,reference_text AS text FROM skillor_d005_review.media_asset WHERE id=${content.assetId}::uuid`
   return assets[0]||null
  },{isolationLevel:'RepeatableRead'})
 },
 async questions(id:string){
  guard();return prisma.$transaction(async tx=>{
   const record=(await list(tx)).find(r=>r.publicId===id&&eligiblePublishedAsset(r)&&(r.type==='lesson'||r.type==='project'))
   if(!record)return []
   return (await body(tx,record.type,id))?.practice||[]
  },{isolationLevel:'RepeatableRead'})
 },
 async register(publicId:string,subject:string){
  guard();return prisma.$executeRaw`INSERT INTO skillor_d005_review.webinar_registration(webinar_id,auth_subject) SELECT id,${subject} FROM skillor_d005_review.webinar WHERE public_id=${publicId}::uuid AND publication='published' AND ends_at>now() AND NOT cancelled ON CONFLICT DO NOTHING`
 },
 async registered(publicId:string,subject:string){
  guard();const rows=await prisma.$queryRaw<WebinarRegistrationResponse[]>`SELECT EXISTS(SELECT 1 FROM skillor_d005_review.webinar_registration r JOIN skillor_d005_review.webinar w ON w.id=r.webinar_id WHERE w.public_id=${publicId}::uuid AND w.publication='published' AND w.ends_at>now() AND NOT w.cancelled AND r.auth_subject=${subject}) AS registered`
  return rows[0]?.registered===true
 }
}
