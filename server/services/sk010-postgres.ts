// Reconstructed development storage. The discovery view contains metadata only.
import { prisma } from '../utils/db'
import { reviewTargetConfirmed } from '../../shared/site/auth-review'
import {resolveDetail} from '../../shared/site/discovery'
import {scopedSearch,featuredRecords} from '../../shared/site/d005-content'
import {d005Limits as limits} from '../../shared/site/d005-limits'
import type { DatabaseClient, ContentDetailRow } from '../../types/server/database.ts'
import type { ContentRecord, DownloadableAsset } from '../../types/server/content.ts'
import type { DetailRequest, SearchRequest } from '../../types/discovery.ts'
import type { ReviewSelection } from '../../types/server/discovery.ts'
import type { WebinarRegistrationResponse } from '../../types/account.ts'
function guard(){if(!reviewTargetConfirmed(process.env))throw createError({statusCode:503,statusMessage:'Development target not verified'})}
async function list(db:DatabaseClient):Promise<ContentRecord[]> {
 const records=await db.$queryRaw<ContentRecord[]>`SELECT minutes, type,public_id::text AS "publicId",slug,title,summary,classification,publication,visibility,access,course_public_id::text AS "coursePublicId",module_position AS "modulePosition",lesson_position AS "lessonPosition",module_title AS "moduleTitle",event_status AS "eventStatus",published_at::text AS "publishedAt",language,level,format,starts_at AS "startsAt",ends_at AS "endsAt",time_zone AS "timeZone",cancelled FROM public.skillor_discovery d ORDER BY public_id LIMIT ${limits.records+1}`
 if(records.length>limits.records)throw createError({statusCode:503,statusMessage:'Reference dataset limit exceeded'})
 return records
}
async function body(db: DatabaseClient, type: ContentRecord['type'], id: string) {
 const rows = await db.$queryRaw<ContentDetailRow[]>`
   SELECT b.markdown, b.asset_id::text AS "assetId", b.practice,
     b.notes_markdown AS "notesMarkdown", b.solution_markdown AS "solutionMarkdown",
     d.language, d.level, d.format, d.starts_at AS "startsAt", d.ends_at AS "endsAt",
     d.time_zone AS "timeZone", d.cancelled
   FROM public.skillor_discovery d
   JOIN public.skillor_content c ON c.public_id = d.public_id
   JOIN public.skillor_body b ON b.content_id = c.id
   WHERE d.type = ${type} AND d.public_id = ${id}::uuid
 `
 return rows[0] || null
}
export const sk010Postgres={
 async search(request:SearchRequest){guard();return scopedSearch(await list(prisma),request)},
 async featured(){
  guard()
  // One bounded metadata-only query. DISTINCT ON elects a single candidate for
  // each independent system rather than transferring the full discovery view.
  const rows=await prisma.$queryRaw<ContentRecord[]>`SELECT DISTINCT ON (type)
    type,public_id::text AS "publicId",slug,title,summary,classification,publication,visibility,access,
    event_status AS "eventStatus",published_at::text AS "publishedAt",cancelled
    FROM public.skillor_discovery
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
   if(!record)return null
   const content=await body(tx,record.type,id);if(!content?.assetId)return null
   const assets=await tx.$queryRaw<DownloadableAsset[]>`SELECT filename,mime,reference_text AS text FROM public.skillor_asset WHERE id=${content.assetId}::uuid`
   return assets[0]||null
  },{isolationLevel:'RepeatableRead'})
 },
 async questions(id:string){
  guard();return prisma.$transaction(async tx=>{
   const record=(await list(tx)).find(r=>r.publicId===id&&(r.type==='lesson'||r.type==='project'))
   if(!record)return []
   return (await body(tx,record.type,id))?.practice||[]
  },{isolationLevel:'RepeatableRead'})
 },
 async register(publicId:string,subject:string){
  guard();return prisma.$executeRaw`INSERT INTO public.skillor_registration(webinar_id,auth_subject)
   SELECT c.id,${subject} FROM public.skillor_content c JOIN public.skillor_webinar w ON w.content_id=c.id
   WHERE c.public_id=${publicId}::uuid AND c.publication='published' AND w.verified_at IS NOT NULL
     AND w.ends_at>now() AND NOT w.cancelled ON CONFLICT DO NOTHING`
 },
 async registered(publicId:string,subject:string){
  guard();const rows=await prisma.$queryRaw<WebinarRegistrationResponse[]>`SELECT EXISTS(SELECT 1 FROM public.skillor_registration r JOIN public.skillor_webinar w ON w.content_id=r.webinar_id
   JOIN public.skillor_content c ON c.id=w.content_id WHERE c.public_id=${publicId}::uuid
   AND c.publication='published' AND w.verified_at IS NOT NULL AND w.ends_at>now()
   AND NOT w.cancelled AND r.auth_subject=${subject}) AS registered`
  return rows[0]?.registered===true
 }
}
