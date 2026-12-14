import type {Prisma} from '@prisma/client'
import type {DomainRecord,ModuleRecord} from '../../shared/site/d005-domain.ts'
const kinds=['course','article','career','project','webinar','resource','lesson'] as const
type Kind=typeof kinds[number]
type Db=Prisma.TransactionClient
function table(kind:Kind){if(!kinds.includes(kind))throw Error('Invalid domain');return 'skillor_d005_review.'+kind}
const columns="r.public_id::text AS \"publicId\",r.slug,r.title,r.summary,r.classification,r.publication,'development' AS visibility,r.access"
export async function readMetadata(tx:Db):Promise<DomainRecord[]>{
 const parts=kinds.map(k=>k==='lesson'?
 "SELECT '"+k+"' AS type,"+columns+",c.public_id::text AS \"coursePublicId\",NULL::text AS \"eventStatus\" FROM "+table(k)+" r JOIN skillor_d005_review.module m ON m.id=r.module_id JOIN skillor_d005_review.course c ON c.id=m.course_id WHERE r.publication='published' AND m.publication='published' AND c.publication='published'":
 "SELECT '"+k+"' AS type,"+columns+",NULL::text AS \"coursePublicId\","+(k==='webinar'?"r.extras->>'eventStatus'":"NULL::text")+" AS \"eventStatus\" FROM "+table(k)+" r WHERE r.publication='published'")
 const rows=await tx.$queryRawUnsafe<DomainRecord[]>(parts.join(' UNION ALL ')+' LIMIT 1001')
 if(rows.length>1000)throw Error('Reference dataset limit exceeded')
 const modules=await tx.$queryRaw<{courseId:string;key:string;title:string;publication:ModuleRecord['publication'];lessons:string[]}[]>`SELECT c.public_id::text AS "courseId",m.module_key AS key,m.title,m.publication,
  ARRAY(SELECT l.public_id::text FROM skillor_d005_review.lesson l WHERE l.module_id=m.id AND l.publication='published' ORDER BY l.position,l.id) AS lessons
  FROM skillor_d005_review.module m JOIN skillor_d005_review.course c ON c.id=m.course_id WHERE c.publication='published' AND m.publication='published' ORDER BY m.position,m.id LIMIT 1001`
 if(modules.length>1000)throw Error('Reference curriculum limit exceeded')
 return rows.map(r=>({...r,...(r.type==='course'?{modules:modules.filter(m=>m.courseId===r.publicId).map(({key,title,publication,lessons})=>({key,title,publication,lessons}))}: {})}))
}
export async function readBody(tx:Db,record:DomainRecord):Promise<DomainRecord>{
 const rows=await tx.$queryRawUnsafe<{markdown:string;extras:Pick<DomainRecord,'body'|'notes'|'practice'|'solution'|'download'>}[]>('SELECT markdown,extras FROM '+table(record.type)+' WHERE public_id=$1::uuid AND publication=\'published\'',record.publicId)
 if(!rows[0])throw Error('Content not found')
 return {...record,...rows[0].extras,markdown:rows[0].markdown}
}
