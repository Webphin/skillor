// Explicit isolated development-only package import. No production migration.
import {readFileSync} from 'node:fs'
import {PrismaClient} from '@prisma/client'
import {reviewTargetConfirmed} from '../../shared/site/auth-review.ts'
import {validateReferencePackage,uuidv7} from '../../shared/site/reference-package.ts'
const [mode='--seed',file='content/development/d004-reference.json']=process.argv.slice(2)
if(!['--seed','--apply','--validate'].includes(mode))throw Error('Expected --seed, --apply or --validate')
const records=validateReferencePackage(JSON.parse(readFileSync(file,'utf8')))
if(mode==='--validate'){console.log('D004_PACKAGE_VALIDATED='+records.length);process.exit(0)}
if(process.env.SKILLOR_REVIEW_AUTH!=='1'||!reviewTargetConfirmed(process.env))throw Error('Verified private development target required')
const db=new PrismaClient({datasources:{db:{url:process.env.DIRECT_URL}}})
try{
 await db.$transaction(async tx=>{
  await tx.$executeRaw`CREATE SCHEMA IF NOT EXISTS skillor_d004_review`
  await tx.$executeRaw`CREATE TABLE IF NOT EXISTS skillor_d004_review.content (
   id uuid PRIMARY KEY CHECK (substring(id::text,15,1)='7'), public_id uuid UNIQUE NOT NULL CHECK (substring(public_id::text,15,1)='4'),
   kind text NOT NULL CHECK (kind IN ('course','lesson','article','career','project','webinar','resource')),
   parent_id uuid REFERENCES skillor_d004_review.content(id), payload jsonb NOT NULL, markdown text NOT NULL,
   CHECK ((kind='lesson')=(parent_id IS NOT NULL)), CHECK (payload->>'visibility'='development'))`
  await tx.$executeRaw`CREATE TABLE IF NOT EXISTS skillor_d004_review.webinar_registration (
   webinar_id uuid NOT NULL REFERENCES skillor_d004_review.content(id), auth_subject text NOT NULL,
   registered_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(webinar_id,auth_subject))`
  for(const r of [...records.filter(r=>r.type!=='lesson'),...records.filter(r=>r.type==='lesson')]){
   const parent=r.coursePublicId?(await tx.$queryRaw`SELECT id::text AS id FROM skillor_d004_review.content WHERE public_id=${r.coursePublicId}::uuid AND kind='course'`)[0]?.id:null
   if(r.type==='lesson'&&!parent)throw Error('Missing course')
   const {markdown,...payload}=r
   const existing=(await tx.$queryRaw`SELECT kind,parent_id::text AS parent_id FROM skillor_d004_review.content WHERE public_id=${r.publicId}::uuid`)[0]
   if(existing&&(existing.kind!==r.type||existing.parent_id!==parent))throw Error('Cannot reassign public content identity')
   if(mode==='--seed')await tx.$executeRaw`INSERT INTO skillor_d004_review.content(id,public_id,kind,parent_id,payload,markdown) VALUES(${uuidv7()}::uuid,${r.publicId}::uuid,${r.type},${parent}::uuid,${JSON.stringify(payload)}::jsonb,${markdown}) ON CONFLICT(public_id) DO NOTHING`
   else await tx.$executeRaw`INSERT INTO skillor_d004_review.content(id,public_id,kind,parent_id,payload,markdown) VALUES(${uuidv7()}::uuid,${r.publicId}::uuid,${r.type},${parent}::uuid,${JSON.stringify(payload)}::jsonb,${markdown}) ON CONFLICT(public_id) DO UPDATE SET payload=EXCLUDED.payload,markdown=EXCLUDED.markdown`
  }
 },{timeout:60000})
 const result=await db.$queryRaw`SELECT count(*)::int AS count FROM skillor_d004_review.content`
 console.log('D004_DATABASE_CONTENT_READY='+result[0].count)
}catch{console.error('D004 development import failed; transaction rolled back if not committed');process.exitCode=1}finally{await db.$disconnect()}
