// D005 development-only independent tables; production ERD remains D012.
import {prisma} from '../utils/db'
import type {Prisma} from '@prisma/client'
import {reviewTargetConfirmed} from '../../shared/site/auth-review'
import {searchRecords,type SearchRequest,type DetailRequest} from '../../shared/site/discovery'
import {detailFrom,type DomainRecord,type ModuleRecord} from '../../shared/site/d005-domain'
const kinds=['course','article','career','project','webinar','resource','lesson'] as const
type Kind=typeof kinds[number]
type Db=Prisma.TransactionClient
function guard(){if(!reviewTargetConfirmed(process.env))throw createError({statusCode:503,statusMessage:'Development target not verified'})}
function table(kind:Kind){if(!kinds.includes(kind))throw Error('Invalid domain');return 'skillor_d005_review.'+kind}
const columns="r.public_id::text AS \"publicId\",r.slug,r.title,r.summary,r.classification,r.publication,'development' AS visibility,r.access"
async function readMetadata(tx:Db):Promise<DomainRecord[]>{
 const parts=kinds.map(k=>k==='lesson'?
 "SELECT '"+k+"' AS type,"+columns+",c.public_id::text AS \"coursePublicId\",NULL::text AS \"eventStatus\" FROM "+table(k)+" r JOIN skillor_d005_review.module m ON m.id=r.module_id JOIN skillor_d005_review.course c ON c.id=m.course_id WHERE r.publication='published' AND m.publication='published' AND c.publication='published'":
 "SELECT '"+k+"' AS type,"+columns+",NULL::text AS \"coursePublicId\","+(k==='webinar'?"r.extras->>'eventStatus'":"NULL::text")+" AS \"eventStatus\" FROM "+table(k)+" r WHERE r.publication='published'")
 const rows=await tx.$queryRawUnsafe<DomainRecord[]>(parts.join(' UNION ALL ')+' LIMIT 1001')
 if(rows.length>1000)throw createError({statusCode:503,statusMessage:'Reference dataset limit exceeded'})
 const modules=await tx.$queryRaw<{courseId:string;key:string;title:string;publication:ModuleRecord['publication'];lessons:string[]}[]>`SELECT c.public_id::text AS "courseId",m.module_key AS key,m.title,m.publication,
  ARRAY(SELECT l.public_id::text FROM skillor_d005_review.lesson l WHERE l.module_id=m.id AND l.publication='published' ORDER BY l.position,l.id) AS lessons
  FROM skillor_d005_review.module m JOIN skillor_d005_review.course c ON c.id=m.course_id WHERE c.publication='published' AND m.publication='published' ORDER BY m.position,m.id LIMIT 1001`
 if(modules.length>1000)throw createError({statusCode:503,statusMessage:'Reference curriculum limit exceeded'})
 return rows.map(r=>({...r,...(r.type==='course'?{modules:modules.filter(m=>m.courseId===r.publicId).map(({key,title,publication,lessons})=>({key,title,publication,lessons}))}: {})}))
}
async function readBody(tx:Db,record:DomainRecord):Promise<DomainRecord>{
 const rows=await tx.$queryRawUnsafe<{markdown:string;extras:Pick<DomainRecord,'body'|'notes'|'practice'|'solution'|'download'>}[]>('SELECT markdown,extras FROM '+table(record.type)+' WHERE public_id=$1::uuid AND publication=\'published\'',record.publicId)
 if(!rows[0])throw createError({statusCode:404,statusMessage:'Content not found'})
 return {...record,...rows[0].extras,markdown:rows[0].markdown}
}
function snapshot<T>(fn:(tx:Db)=>Promise<T>){guard();return prisma.$transaction(fn,{isolationLevel:'RepeatableRead'})}
export const pgReferenceRepository={
 async search(request:SearchRequest){return snapshot(async tx=>searchRecords(await readMetadata(tx),request,true))},
 async detail(){return snapshot(readMetadata)},
 async content(){return snapshot(readMetadata)},
 async selected(request:DetailRequest,authenticated:boolean){return snapshot(async tx=>{
  const records=await readMetadata(tx),result=detailFrom(records,request,authenticated)
  const meta=result.status==='found'?records.find(r=>r.publicId.toLowerCase()===request.publicId.toLowerCase()):undefined
  return {records,result,record:meta?await readBody(tx,meta):undefined}
 })},
 async download(id:string){return snapshot(async tx=>{const meta=(await readMetadata(tx)).find(r=>r.publicId===id&&(r.type==='resource'||r.type==='webinar'));return meta?readBody(tx,meta):undefined})},
 async register(publicId:string,subject:string){guard();return prisma.$executeRaw`INSERT INTO skillor_d005_review.webinar_registration(webinar_id,auth_subject)
 SELECT id,${subject} FROM skillor_d005_review.webinar WHERE public_id=${publicId}::uuid AND publication='published' AND extras->>'eventStatus'='upcoming' ON CONFLICT DO NOTHING`},
 async registered(publicId:string,subject:string){guard();const rows=await prisma.$queryRaw<{registered:boolean}[]>`SELECT EXISTS(SELECT 1 FROM skillor_d005_review.webinar_registration r JOIN skillor_d005_review.webinar c ON r.webinar_id=c.id WHERE c.public_id=${publicId}::uuid AND c.publication='published' AND c.extras->>'eventStatus'='upcoming' AND r.auth_subject=${subject}) AS registered`;return rows[0]?.registered===true}
}
