// D005 isolated reference schema. D012 owns the final production migration.
import {readFileSync} from 'node:fs'
import {PrismaClient} from '@prisma/client'
import {reviewTargetConfirmed} from '../../shared/site/auth-review.ts'
import {uuidv7} from '../../shared/site/reference-package.ts'
import {validateDomainPackage} from '../../shared/site/d005-domain.ts'
const [mode='--seed',file='content/development/d005-reference.json']=process.argv.slice(2)
if(!['--seed','--apply','--validate'].includes(mode))throw Error('Expected --seed, --apply or --validate')
const records=validateDomainPackage(JSON.parse(readFileSync(file,'utf8')))
if(mode==='--validate'){console.log('D005_PACKAGE_VALIDATED='+records.length);process.exit(0)}
if(process.env.SKILLOR_REVIEW_AUTH!=='1'||!reviewTargetConfirmed(process.env))throw Error('Verified private development target required')
const db=new PrismaClient({datasources:{db:{url:process.env.DIRECT_URL}}})
const kinds=['course','article','career','project','webinar','resource','lesson']
const schema='skillor_d005_review'
const table=kind=>{if(!kinds.includes(kind))throw Error('Invalid domain');return schema+'.'+kind}
const common=`id uuid PRIMARY KEY CHECK (substring(id::text,15,1)='7'), public_id uuid UNIQUE NOT NULL CHECK (substring(public_id::text,15,1)='4'),
 slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), title text NOT NULL, summary text NOT NULL,
 classification jsonb NOT NULL CHECK (jsonb_typeof(classification)='array'), publication text NOT NULL CHECK(publication IN ('draft','published','archived')),
 access text NOT NULL CHECK(access IN ('open','authenticated')), markdown text NOT NULL, extras jsonb NOT NULL DEFAULT '{}'::jsonb,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), published_at timestamptz`
try{
 await db.$transaction(async tx=>{
  await tx.$executeRaw`CREATE SCHEMA IF NOT EXISTS skillor_d005_review`
  // Fixed table identifiers only. Every author-provided value is bound.
  for(const k of kinds.filter(k=>k!=='lesson'))await tx.$executeRawUnsafe('CREATE TABLE IF NOT EXISTS '+table(k)+' ('+common+(k==='course'?", CHECK(access='open')":'')+')')
  await tx.$executeRaw`CREATE TABLE IF NOT EXISTS skillor_d005_review.module (
   id uuid PRIMARY KEY CHECK(substring(id::text,15,1)='7'), course_id uuid NOT NULL REFERENCES skillor_d005_review.course(id),
   module_key text NOT NULL, title text NOT NULL, publication text NOT NULL CHECK(publication IN ('published','draft','archived')),
   position integer NOT NULL CHECK(position>=0), UNIQUE(course_id,module_key))`
  await tx.$executeRawUnsafe('CREATE TABLE IF NOT EXISTS '+table('lesson')+' ('+common+', module_id uuid NOT NULL REFERENCES skillor_d005_review.module(id), position integer NOT NULL CHECK(position>=0))')
  await tx.$executeRaw`CREATE TABLE IF NOT EXISTS skillor_d005_review.webinar_registration (
   webinar_id uuid NOT NULL REFERENCES skillor_d005_review.webinar(id), auth_subject text NOT NULL, registered_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(webinar_id,auth_subject))`
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(505004)::text AS locked`
  // Forbid reassignment of a public ID across domains. Full-package updates must
  // explicitly archive omitted records rather than silently dropping them.
  const known=new Map()
  for(const k of kinds){const rows=await tx.$queryRawUnsafe('SELECT public_id::text AS id FROM '+table(k));for(const r of rows){if(known.has(r.id))throw Error('Duplicate public identity in database');known.set(r.id,k)}}
  if(mode==='--apply'&&[...known].some(([id,k])=>!records.some(r=>r.publicId===id&&r.type===k)))throw Error('Existing records must be explicitly retained or archived')
  for(const r of records)if(known.has(r.publicId)&&known.get(r.publicId)!==r.type)throw Error('Cannot reassign public identity')
  const add=async(r,moduleId=null,position=null)=>{
   const {type,publicId,slug,title,summary,classification,publication,access,markdown='',body,notes,practice,solution,download,eventStatus}=r
   const extras=JSON.stringify({body,notes,practice,solution,download,eventStatus})
   const args=[uuidv7(),publicId,slug,title,summary,JSON.stringify(classification),publication,access,markdown,extras]
   const lesson=type==='lesson'
   const names='id,public_id,slug,title,summary,classification,publication,access,markdown,extras,published_at'+(lesson?',module_id,position':'')
   const values="$1::uuid,$2::uuid,$3,$4,$5,$6::jsonb,$7,$8,$9,$10::jsonb,CASE WHEN $7='published' THEN now() ELSE NULL END"+(lesson?',$11::uuid,$12':'')
   if(lesson){args.push(moduleId,position);const existing=(await tx.$queryRaw`SELECT c.public_id::text AS course FROM skillor_d005_review.lesson l JOIN skillor_d005_review.module m ON m.id=l.module_id JOIN skillor_d005_review.course c ON c.id=m.course_id WHERE l.public_id=${publicId}::uuid`)[0];if(existing&&existing.course!==r.coursePublicId)throw Error('Cannot transfer lesson between courses')}
   const update=mode==='--seed'?'DO NOTHING':"DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,classification=EXCLUDED.classification,publication=EXCLUDED.publication,access=EXCLUDED.access,markdown=EXCLUDED.markdown,extras=EXCLUDED.extras,updated_at=now(),published_at=COALESCE("+table(type)+".published_at,EXCLUDED.published_at)"+(lesson?',module_id=EXCLUDED.module_id,position=EXCLUDED.position':'')
   await tx.$executeRawUnsafe('INSERT INTO '+table(type)+' ('+names+') VALUES('+values+') ON CONFLICT(public_id) '+update,...args)
  }
  for(const r of records.filter(r=>r.type!=='lesson'))await add(r)
  for(const c of records.filter(r=>r.type==='course')){
   const course=(await tx.$queryRaw`SELECT id::text AS id FROM skillor_d005_review.course WHERE public_id=${c.publicId}::uuid`)[0].id
   if(mode==='--apply'){const existing=await tx.$queryRaw`SELECT module_key FROM skillor_d005_review.module WHERE course_id=${course}::uuid`;if(existing.some(m=>!c.modules.some(x=>x.key===m.module_key)))throw Error('Existing modules must be explicitly retained or archived')}
   for(const [mi,m] of c.modules.entries()){
    const update=mode==='--seed'?'DO NOTHING':'DO UPDATE SET title=EXCLUDED.title,publication=EXCLUDED.publication,position=EXCLUDED.position'
    await tx.$executeRawUnsafe('INSERT INTO skillor_d005_review.module(id,course_id,module_key,title,publication,position) VALUES($1::uuid,$2::uuid,$3,$4,$5,$6) ON CONFLICT(course_id,module_key) '+update,uuidv7(),course,m.key,m.title,m.publication,mi)
    const module=(await tx.$queryRaw`SELECT id::text AS id FROM skillor_d005_review.module WHERE course_id=${course}::uuid AND module_key=${m.key}`)[0].id
    for(const [li,id] of m.lessons.entries())await add(records.find(r=>r.publicId===id),module,li)
   }
  }
 },{timeout:60000})
 const count=(await db.$queryRawUnsafe(kinds.map(k=>'SELECT count(*)::int AS n FROM '+table(k)).join(' UNION ALL '))).reduce((n,r)=>n+r.n,0)
 console.log('D005_DATABASE_CONTENT_READY='+count)
}catch(e){console.error('D005 development import failed; transaction rolled back if not committed',e instanceof Error?e.name:'Error');process.exitCode=1}finally{await db.$disconnect()}
