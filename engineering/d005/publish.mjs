// D005 development-only local publisher. Usage is documented in README.md.
import {readFileSync,writeFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {uuidv7} from '../../shared/site/reference-package.ts'
import {isPublicId,isSlug} from '../../shared/site/navigation.ts'
import {consistentDatabasePair} from '../../shared/site/auth-review.ts'
import {referenceBlocks} from '../../shared/site/reference-markdown.ts'
const groups={articles:'article',courses:'course',careers:'career',projects:'project',webinars:'webinar',resources:'resource'}
const states=['draft','published','archived'],id7=/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const fail=m=>{throw Error(m)}
export function validate(pkg){
 if(!pkg||!Array.isArray(pkg.assets)||Object.keys(groups).some(g=>!Array.isArray(pkg[g])))fail('Expected six independent content arrays and assets')
 const ids=new Set(),pubs=new Set(),assets=new Set()
 function internal(id){if(typeof id!=='string'||!id7.test(id)||ids.has(id))fail('Invalid or duplicated internal identity');ids.add(id)}
 for(const a of pkg.assets){internal(a.id);if(!/^[a-z0-9-]+\.csv$/.test(a.filename)||a.mime!=='text/csv'||typeof a.text!=='string'||Buffer.byteLength(a.text)>65536)fail('Invalid reference asset');assets.add(a.id)}
 function record(r,type){internal(r.id);if(r.type!==type||!isPublicId(r.publicId)||pubs.has(r.publicId)||!isSlug(r.slug)||typeof r.title!=='string'||!r.title.trim()||r.title.length>240||typeof r.summary!=='string'||r.summary.length>320||typeof r.markdown!=='string'||r.markdown.length>200000||!states.includes(r.publication)||r.visibility!=='development'||!['open','authenticated'].includes(r.access)||!Array.isArray(r.classification)||r.classification.some(c=>typeof c!=='string'||!c.trim()||c.length>120)||r.assetId&&!assets.has(r.assetId))fail('Invalid '+type+' '+r.publicId);pubs.add(r.publicId)
 for(const field of ['solutionMarkdown','notesMarkdown'])if(r[field]!==undefined&&(typeof r[field]!=='string'||r[field].length>200000||field==='solutionMarkdown'&&type!=='project'||field==='notesMarkdown'&&type!=='lesson'))fail('Invalid optional content section')
 if(r.cancelled!==undefined&&(type!=='webinar'||typeof r.cancelled!=='boolean'))fail('Invalid cancellation state')
 if(r.practice){if(!['lesson','project'].includes(type)||!Array.isArray(r.practice)||r.practice.length>100)fail('Invalid practice');const questions=new Set();for(const q of r.practice){if(typeof q.id!=='string'||!q.id||q.id.length>80||questions.has(q.id)||!['single','multiple','numeric'].includes(q.kind)||typeof q.prompt!=='string'||!q.prompt.trim()||typeof q.explanation!=='string'||!q.explanation.trim()||!Array.isArray(q.answer)||!q.answer.length||new Set(q.answer).size!==q.answer.length||q.answer.some(a=>typeof a!=='string'))fail('Invalid practice question');questions.add(q.id);if(q.kind==='numeric'){if(q.answer.length!==1||!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(q.answer[0])||!Number.isFinite(Number(q.answer[0])))fail('Invalid numeric answer')}else if(!Array.isArray(q.options)||q.options.length<2||q.options.some(o=>typeof o!=='string'||!o.trim())||q.answer.some(a=>!/^\d+$/.test(a)||String(Number(a))!==a||Number(a)>=q.options.length)||q.kind==='single'&&q.answer.length!==1)fail('Invalid choice answer')}}
 if(type==='webinar'){if(!Number.isFinite(Date.parse(r.startsAt))||!Number.isFinite(Date.parse(r.endsAt))||Date.parse(r.endsAt)<=Date.parse(r.startsAt))fail('Invalid webinar times');new Intl.DateTimeFormat('en',{timeZone:r.timeZone})}
 if(type==='course'){if(r.access!=='open'||!Array.isArray(r.modules)||r.publication==='published'&&!r.modules.some(m=>m.publication==='published'&&m.lessons?.some(l=>l.publication==='published')))fail('Invalid course');for(const m of r.modules){internal(m.id);if(!m.title?.trim()||!states.includes(m.publication)||!Array.isArray(m.lessons))fail('Invalid module');for(const l of m.lessons)record(l,'lesson')}}
 }
 for(const [group,type] of Object.entries(groups))for(const r of pkg[group])record(r,type)
 if(pubs.size>1000)fail('Dataset limit exceeded')
 return pkg
}
const all=p=>Object.keys(groups).flatMap(g=>p[g].flatMap(r=>r.type==='course'?[r,...r.modules.flatMap(m=>m.lessons)]:[r]))
export function statusChange(pkg,id,state){if(!states.includes(state))fail('Invalid status');const r=all(pkg).find(x=>x.publicId===id)||pkg.courses.flatMap(c=>c.modules).find(m=>m.id===id);if(!r)fail('Unknown identity');r.publication=state;return pkg}
export function createRecord(pkg,group,title,slug){if(!groups[group]||!title||!isSlug(slug))fail('Provide group, title and valid slug');const r={id:uuidv7(),publicId:randomUUID(),type:groups[group],title,slug,summary:'',markdown:'',classification:[],publication:'draft',visibility:'development',access:'open'};if(group==='courses')r.modules=[];if(group==='webinars')fail('Create webinar draft in package with explicit start/end/time zone');pkg[group].push(r);return r}
async function apply(pkg){
 if(!consistentDatabasePair(process.env)||process.env.SKILLOR_D005_PUBLISH_CONFIRM!=='development'||new URL(process.env.DIRECT_URL).hostname!==process.env.SKILLOR_D005_DEVELOPMENT_HOST)fail('Refusing write: verified matching development database URLs and explicit environment confirmation required')
 const {PrismaClient}=await import('@prisma/client');const db=new PrismaClient()
 try{await db.$transaction(async tx=>{
  const [guard]=await tx.$queryRaw`SELECT to_regnamespace('skillor_d005_review') IS NOT NULL AS ready`;if(!guard?.ready)fail('Isolated schema not provisioned')
  const schema='skillor_d005_review'
  // Existing content cannot disappear through an omitted package entry; archive deliberately.
  for(const table of [...Object.values(groups),'lesson']){const prior=await tx.$queryRawUnsafe('SELECT public_id::text AS public_id FROM '+schema+'.'+table);const supplied=new Set(all(pkg).filter(r=>r.type===table).map(r=>r.publicId));if(prior.some(r=>!supplied.has(r.public_id)))fail('Existing '+table+' omitted: archive explicitly instead')}
  const oldModules=await tx.$queryRawUnsafe('SELECT id::text AS id FROM '+schema+'.module');const suppliedModules=new Set(pkg.courses.flatMap(c=>c.modules.map(m=>m.id)));if(oldModules.some(m=>!suppliedModules.has(m.id)))fail('Existing module omitted: archive explicitly instead')
  // Temporarily move positions out of range, then reassign the complete ordered hierarchy atomically.
  await tx.$executeRawUnsafe('UPDATE '+schema+'.module SET position=position+1000000');await tx.$executeRawUnsafe('UPDATE '+schema+'.lesson SET position=position+1000000');
  async function put(table,cols,values,types,conflict='id'){const allowed=[...Object.values(groups),'module','lesson','media_asset'];if(!allowed.includes(table))fail('Invalid table');const placeholders=values.map((_,i)=>'$'+(i+1)+(types[i]?'::'+types[i]:''));await tx.$executeRawUnsafe('INSERT INTO '+schema+'.'+table+' ('+cols.join(',')+') VALUES ('+placeholders.join(',')+') ON CONFLICT ('+conflict+') DO UPDATE SET '+cols.filter(c=>c!==conflict&&c!=='id').map(c=>c+'=EXCLUDED.'+c).join(',')+(table==='module'||table==='media_asset'?'':',updated_at=now()'),...values)}
  for(const a of pkg.assets)await put('media_asset',['id','filename','mime','reference_text'],[a.id,a.filename,a.mime,a.text],['uuid'])
  async function record(r,extra={},casts={}){const cols=['id','public_id','slug','title','summary','markdown','classification','publication','visibility','access','asset_id'],values=[r.id,r.publicId,r.slug,r.title,r.summary,r.markdown,r.classification,r.publication,r.visibility,r.access,r.assetId||null],types=['uuid','uuid','','','','','text[]','','','','uuid'];for(const [key,value] of Object.entries(extra)){cols.push(key);values.push(key==='practice'?JSON.stringify(value):value);types.push(casts[key]||'')}const existing=await tx.$queryRawUnsafe('SELECT id::text FROM '+schema+'.'+r.type+' WHERE public_id=$1::uuid',r.publicId);if(existing[0]&&existing[0].id!==r.id)fail('Internal identity mismatch; aborting');await put(r.type,cols,values,types,'public_id');await tx.$executeRawUnsafe('UPDATE '+schema+'.'+r.type+' SET published_at=COALESCE(published_at,now()) WHERE public_id=$1::uuid AND publication=\'published\'',r.publicId)}
  for(const [group,type] of Object.entries(groups))for(const r of pkg[group]){
   await record(r,type==='course'?{language:r.language||null,level:r.level||null}:type==='project'?{practice:r.practice||[],solution_markdown:r.solutionMarkdown||null}:type==='webinar'?{starts_at:r.startsAt,ends_at:r.endsAt,time_zone:r.timeZone,cancelled:!!r.cancelled}:type==='resource'?{format:r.format||null}:{},{practice:'jsonb',starts_at:'timestamptz',ends_at:'timestamptz'})
   if(type==='course'){for(const [i,m] of r.modules.entries()){await put('module',['id','course_id','title','position','publication'],[m.id,r.id,m.title,i+1,m.publication],['uuid','uuid','','int']);for(const [j,l] of m.lessons.entries())await record(l,{module_id:m.id,position:j+1,practice:l.practice||[],notes_markdown:l.notesMarkdown||null},{module_id:'uuid',position:'int',practice:'jsonb'})}}
  }
 },{timeout:30000});console.log('D005 package applied transactionally')}finally{await db.$disconnect()}
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
 const [command,file,...args]=process.argv.slice(2);if(!file)fail('Usage: publish.mjs <validate|preview|create|publish|unpublish|archive|apply> <package.json> [arguments]')
 const p=validate(JSON.parse(readFileSync(file,'utf8')))
 if(command==='validate')console.log('Valid package: '+all(p).length+' records')
 else if(command==='preview'){for(const r of all(p).filter(r=>!args[0]||r.publicId===args[0]))console.log(r.type+' | '+r.publication+' | '+r.title+'\n'+JSON.stringify(referenceBlocks(r.markdown),null,2))}
 else if(command==='create'){createRecord(p,args[0],args[1],args[2]);writeFileSync(file,JSON.stringify(validate(p),null,2)+'\n')}
 else if(['publish','unpublish','archive'].includes(command)){statusChange(p,args[0],{publish:'published',unpublish:'draft',archive:'archived'}[command]);writeFileSync(file,JSON.stringify(validate(p),null,2)+'\n')}
 else if(command==='apply')await apply(p)
 else fail('Unknown command')
}
