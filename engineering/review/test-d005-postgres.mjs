// Actual disposable PostgreSQL integration; never points at production.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PrismaClient} from '@prisma/client'
import {writeDomains} from './d005-store.mjs'
import {readMetadata,readBody} from '../../server/services/d005-store.ts'
import {curriculum,detailFrom} from '../../shared/site/d005-domain.ts'
const url=process.env.D005_CI_DATABASE_URL
if(url!=='postgresql://skillor:fixture@127.0.0.1:5432/skillor_d005_ci')throw Error('Disposable CI database required')
const db=new PrismaClient({datasources:{db:{url}}})
const data=JSON.parse(readFileSync('content/development/d005-reference.json','utf8'))
try{
 assert.equal(await writeDomains(db,'--seed',data),data.length)
 const original=await db.$queryRaw`SELECT id::text AS id,title FROM skillor_d005_review.course ORDER BY public_id`
 const c=data.find(r=>r.type==='course'),l=data.find(r=>r.type==='lesson'&&r.access==='authenticated')
 const first=await db.$transaction(readMetadata)
 assert.equal(first.length,data.length);assert.ok(first.every(r=>!('markdown' in r)&&!('extras' in r)))
 assert.equal(curriculum(first,c.publicId).length,2)
 const privateLesson=first.find(r=>r.publicId===l.publicId),req={section:'learn',publicId:l.publicId,slug:l.slug,coursePublicId:c.publicId,courseSlug:c.slug}
 assert.equal(detailFrom(first,req,false).status,'sign-in')
 assert.equal(detailFrom(first,req,true).status,'found')
 assert.ok((await db.$transaction(tx=>readBody(tx,privateLesson))).markdown)
 const changed=structuredClone(data);const cc=changed.find(r=>r.publicId===c.publicId);cc.title='Revised course title';cc.modules.reverse()
 assert.equal(await writeDomains(db,'--seed',changed),data.length)
 assert.deepEqual(await db.$queryRaw`SELECT id::text AS id,title FROM skillor_d005_review.course ORDER BY public_id`,original)
 await writeDomains(db,'--apply',changed)
 const updated=await db.$transaction(readMetadata);assert.equal(updated.find(r=>r.publicId===c.publicId).title,'Revised course title');assert.ok(curriculum(updated,c.publicId)[0].lessons[0].url.includes(cc.modules[0].lessons[0]))
 assert.equal((await db.$queryRaw`SELECT id::text AS id FROM skillor_d005_review.course ORDER BY public_id`)[0].id,original[0].id)
 cc.modules[0].publication='draft';await writeDomains(db,'--apply',changed);const hidden=await db.$transaction(readMetadata);assert.ok(!hidden.some(r=>r.publicId===cc.modules[0].lessons[0]))
 await assert.rejects(writeDomains(db,'--apply',changed.filter(r=>r.type!=='article')),/explicitly retained/)
 assert.equal((await db.$transaction(readMetadata)).length,hidden.length)
 console.log('D005_POSTGRES_RELATIONAL_ACCEPTANCE')
}finally{await db.$disconnect()}
