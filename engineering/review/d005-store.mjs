import {uuidv7} from '../../shared/site/reference-package.ts'
import {validateDomainPackage} from '../../shared/site/d005-domain.ts'
const kinds=['course','article','career','project','webinar','resource','lesson']
const schema='skillor_d005_review'
const table=kind=>{if(!kinds.includes(kind))throw Error('Invalid domain');return schema+'.'+kind}
const common=`id uuid PRIMARY KEY CHECK (substring(id::text,15,1)='7'), public_id uuid UNIQUE NOT NULL CHECK (substring(public_id::text,15,1)='4'),
 slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), title text NOT NULL, summary text NOT NULL,
 classification jsonb NOT NULL CHECK (jsonb_typeof(classification)='array'), publication text NOT NULL CHECK(publication IN ('draft','published','archived')),
 access text NOT NULL CHECK(access IN ('open','authenticated')), markdown text NOT NULL, extras jsonb NOT NULL DEFAULT '{}'::jsonb,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), published_at timestamptz`
export async function writeDomains(db,mode,input,assets=[]){
 if(!['--seed','--apply'].includes(mode))throw Error('Explicit write mode required');const records=validateDomainPackage(input);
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
  await tx.$executeRaw`CREATE TABLE IF NOT EXISTS skillor_d005_review.media_asset (
   id uuid PRIMARY KEY CHECK(substring(id::text,15,1)='7'), asset_key text UNIQUE NOT NULL, digest text UNIQUE NOT NULL CHECK(digest ~ '^[a-f0-9]{64} of a public ID across domains. Full-package updates must
  // explicitly archive omitted records rather than silently dropping them.
  const known=new Map()
  for(const k of kinds){const rows=await tx.$queryRawUnsafe('SELECT public_id::text AS id FROM '+table(k));for(const r of rows){if(known.has(r.id))throw Error('Duplicate public identity in database');known.set(r.id,k)}}
  if(mode==='--apply'&&[...known].some(([id,k])=>!records.some(r=>r.publicId===id&&r.type===k)))throw Error('Existing records must be explicitly retained or archived')
  for(const r of records)if(known.has(r.publicId)&&known.get(r.publicId)!==r.type)throw Error('Cannot reassign public identity')
  const add=async(r,moduleId=null,position=null)=>{
   const {type,publicId,slug,title,summary,classification,publication,access,markdown='',body,notes,practice,solution,eventStatus}=r
   const extras=JSON.stringify({body,notes,practice,solution,eventStatus})
   const args=[uuidv7(),publicId,slug,title,summary,JSON.stringify(classification),publication,access,markdown,extras]
   const lesson=type==='lesson'
   const names='id,public_id,slug,title,summary,classification,publication,access,markdown,extras,published_at'+(lesson?',module_id,position':'')
   const values="$1::uuid,$2::uuid,$3,$4,$5,$6::jsonb,$7,$8,$9,$10::jsonb,CASE WHEN $7='published' THEN now() ELSE NULL END"+(lesson?',$11::uuid,$12':'')
   if(lesson){args.push(moduleId,position);const existing=(await tx.$queryRaw`SELECT c.public_id::text AS course FROM skillor_d005_review.lesson l JOIN skillor_d005_review.module m ON m.id=l.module_id JOIN skillor_d005_review.course c ON c.id=m.course_id WHERE l.public_id=${publicId}::uuid`)[0];if(existing&&existing.course!==r.coursePublicId)throw Error('Cannot transfer lesson between courses')}
   const update=mode==='--seed'?'DO NOTHING':"DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,classification=EXCLUDED.classification,publication=EXCLUDED.publication,access=EXCLUDED.access,markdown=EXCLUDED.markdown,extras=EXCLUDED.extras,updated_at=now(),published_at=COALESCE("+table(type)+".published_at,EXCLUDED.published_at)"+(lesson?',module_id=EXCLUDED.module_id,position=EXCLUDED.position':'')
   await tx.$executeRawUnsafe('INSERT INTO '+table(type)+' ('+names+') VALUES('+values+') ON CONFLICT(public_id) '+update,...args)
   if(mode==='--seed'&&known.has(publicId))return
   const rid=(await tx.$queryRawUnsafe('SELECT id::text AS id FROM '+table(type)+' WHERE public_id=$1::uuid',publicId))[0].id
   if(mode==='--apply')await tx.$executeRawUnsafe('DELETE FROM '+table(type)+'_attachment WHERE record_id=$1::uuid',rid)
   for(const [pos,ref] of (r.attachments||[]).entries()){const asset=(await tx.$queryRaw`SELECT id::text AS id FROM skillor_d005_review.media_asset WHERE asset_key=${ref.key}`)[0];if(!asset)throw Error('Missing media asset');await tx.$executeRawUnsafe('INSERT INTO '+table(type)+'_attachment(record_id,asset_id,title,position) VALUES($1::uuid,$2::uuid,$3,$4::int)',rid,asset.id,ref.title,pos)}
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
 return count
}
),
   filename text NOT NULL,mime text NOT NULL,size integer NOT NULL CHECK(size>0))`
  for(const k of kinds)await tx.$executeRawUnsafe('CREATE TABLE IF NOT EXISTS '+table(k)+'_attachment (record_id uuid NOT NULL REFERENCES '+table(k)+'(id),asset_id uuid NOT NULL REFERENCES skillor_d005_review.media_asset(id),title text NOT NULL,position integer NOT NULL,PRIMARY KEY(record_id,asset_id))')
  for(const a of assets){const existing=(await tx.$queryRaw`SELECT digest,filename,mime,size FROM skillor_d005_review.media_asset WHERE asset_key=${a.key}`)[0];if(existing&&(existing.digest!==a.digest||existing.filename!==a.filename||existing.mime!==a.mime||existing.size!==a.size))throw Error('Immutable asset identity changed')
   await tx.$executeRaw`INSERT INTO skillor_d005_review.media_asset(id,asset_key,digest,filename,mime,size) VALUES(${uuidv7()}::uuid,${a.key},${a.digest},${a.filename},${a.mime},${a.size}::int) ON CONFLICT(asset_key) DO NOTHING`}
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
 return count
}
