// Provisional D004 development adapter, not the final D012 production schema.
import {prisma} from '../utils/db'
import {reviewTargetConfirmed} from '../../shared/site/auth-review'
import {normalizeSearch,searchRecords} from '../../shared/site/discovery'
import type { SearchRequest } from '../../types/discovery.ts'
import type { ReferencePayloadRow, ReferenceMarkdownRow } from '../../types/server/database.ts'
import type { WebinarRegistrationResponse } from '../../types/account.ts'
function guard(){if(!reviewTargetConfirmed(process.env))throw createError({statusCode:503,statusMessage:'Development target not verified'})}
export const pgReferenceRepository={
 async search(request:SearchRequest){
  guard()
  // Query only safe metadata. Match with bound SQL parameters; include published
  // course ancestors for nested canonical paths. Shared policy rechecks scope.
  const q=request.q.toLowerCase(),type=request.type,category=request.category||''
  const rows=await prisma.$queryRaw<ReferencePayloadRow[]>`SELECT payload - 'body' - 'sections' - 'download' - 'modules' AS payload
   FROM skillor_d004_review.content WHERE payload->>'publication'='published' AND payload->>'visibility'='development'
   AND (kind='course' OR ((${type}='' OR kind=${type}) AND
     (${q}='' OR strpos(lower(payload->>'title'),${q})>0 OR strpos(lower(payload->>'summary'),${q})>0 OR EXISTS (SELECT 1 FROM jsonb_array_elements_text(payload->'classification') c WHERE strpos(lower(c),${q})>0))
     AND (${category}='' OR (payload->'classification') ? ${category})))
   ORDER BY public_id LIMIT 1001`
  if(rows.length>1000)throw createError({statusCode:503,statusMessage:'Reference dataset limit exceeded'})
  const choices=await prisma.$queryRaw<ReferencePayloadRow[]>`SELECT payload - 'body' - 'sections' - 'download' - 'modules' AS payload FROM skillor_d004_review.content WHERE payload->>'publication'='published' AND payload->>'visibility'='development' ORDER BY public_id LIMIT 1001`
  if(choices.length>1000)throw createError({statusCode:503,statusMessage:'Reference dataset limit exceeded'})
  const results=searchRecords(rows.map(r=>r.payload),request,true)
  return {...results,categories:searchRecords(choices.map(r=>r.payload),normalizeSearch({type:request.type},request.scope),true).categories}
 },
 async detail(){return this.content()},
 async content(){
  guard()
  const rows=await prisma.$queryRaw<ReferenceMarkdownRow[]>`SELECT payload,markdown FROM skillor_d004_review.content WHERE payload->>'publication'='published' AND payload->>'visibility'='development' ORDER BY public_id LIMIT 1001`
  if(rows.length>1000)throw createError({statusCode:503,statusMessage:'Reference dataset limit exceeded'})
  return rows.map(r=>({...r.payload,markdown:r.markdown}))
 },
 async register(publicId:string,subject:string){
  guard()
  const n=await prisma.$executeRaw`INSERT INTO skillor_d004_review.webinar_registration(webinar_id,auth_subject)
   SELECT id,${subject} FROM skillor_d004_review.content WHERE public_id=${publicId}::uuid AND kind='webinar' AND payload->>'publication'='published' AND payload->>'visibility'='development' AND payload->>'eventStatus'='upcoming' ON CONFLICT DO NOTHING`
  return n
 },
 async registered(publicId:string,subject:string){
  guard()
  const rows=await prisma.$queryRaw<WebinarRegistrationResponse[]>`SELECT EXISTS(SELECT 1 FROM skillor_d004_review.webinar_registration r JOIN skillor_d004_review.content c ON r.webinar_id=c.id WHERE c.public_id=${publicId}::uuid AND c.kind='webinar' AND c.payload->>'publication'='published' AND r.auth_subject=${subject}) AS registered`
  return rows[0]?.registered===true
 }
}
