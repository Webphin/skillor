// D005 development-only local publisher. Usage is documented in README.md.
import {publishReconstructed} from '../sk010/publish.mjs'
import {classify, edition} from '../../shared/site/editorial.ts'
import {readFileSync,writeFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {uuidv7} from '../../shared/site/reference-package.ts'
import {isPublicId,isSlug} from '../../shared/site/navigation.ts'
import {consistentDatabasePair} from '../../shared/site/auth-review.ts'
import {referenceBlocks} from '../../shared/site/reference-markdown.ts'
import {d005ContentGroups as groups,d005Limits as limits} from '../../shared/site/d005-limits.ts'
const states=['draft','published','archived'],id7=/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const fail=m=>{throw Error(m)}
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const text=(v,max,required=false)=>typeof v==='string'&&v.length<=max&&(!required||v.trim().length>0)&&!v.includes('\0')
const canonicalPublicId=v=>isPublicId(v)&&v===v.toLowerCase()
const optional=(r,key,max)=>r[key]===undefined||text(r[key],max)
const allowedFields=(value,fields)=>Object.keys(value).every(key=>fields.includes(key))
const baseFields=['id','publicId','type','slug','title','summary','markdown','classification','publication','visibility','access','assetId']
const sectionFields={article:[],course:['modules','language','level'],career:[],project:['practice','solutionMarkdown'],webinar:['startsAt','endsAt','timeZone','cancelled'],resource:['format'],lesson:['practice','notesMarkdown']}
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(v)&&Number.isFinite(Date.parse(v))
export function validate(pkg){
 if(!object(pkg)||!allowedFields(pkg,[...Object.keys(groups),'assets'])||!Array.isArray(pkg.assets)||Object.keys(groups).some(g=>!Array.isArray(pkg[g])))fail('Expected six independent content arrays and assets')
 if(pkg.assets.length>limits.assets)fail('Asset limit exceeded')
 const ids=new Set(),pubs=new Set(),assets=new Set();let moduleCount=0
 function internal(id){if(typeof id!=='string'||!id7.test(id)||ids.has(id))fail('Invalid or duplicated internal identity');ids.add(id)}
 for(const a of pkg.assets){
  if(!object(a)||!allowedFields(a,['id','filename','mime','text']))fail('Invalid reference asset')
  internal(a.id)
  if(!text(a.filename,180,true)||!/^[a-z0-9-]+\.csv$/.test(a.filename)||a.mime!=='text/csv'||!text(a.text,limits.assetBytes)||Buffer.byteLength(a.text)>limits.assetBytes)fail('Invalid reference asset')
  assets.add(a.id)
 }
 function practice(items,type){
  if(!['lesson','project'].includes(type)||!Array.isArray(items)||items.length>limits.questionCount)fail('Invalid practice')
  const questions=new Set()
  for(const q of items){
   if(!object(q)||!allowedFields(q,['id','kind','prompt','stimulus','options','answer','explanation'])||!text(q.id,limits.questionId,true)||!/^[-a-zA-Z0-9_]+$/.test(q.id)||questions.has(q.id)||!['single','multiple','numeric'].includes(q.kind)||!text(q.prompt,limits.questionText,true)||!optional(q,'stimulus',limits.questionText)||!text(q.explanation,limits.questionText,true)||!Array.isArray(q.answer)||!q.answer.length||q.answer.length>limits.answerCount||new Set(q.answer).size!==q.answer.length||q.answer.some(a=>!text(a,limits.answerLength,true)))fail('Invalid practice question')
   questions.add(q.id)
   if(q.kind==='numeric'){
    if(q.options!==undefined||q.answer.length!==1||!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(q.answer[0])||!Number.isFinite(Number(q.answer[0])))fail('Invalid numeric answer')
   }else if(!Array.isArray(q.options)||q.options.length<2||q.options.length>limits.answerCount||q.options.some(o=>!text(o,limits.optionText,true))||q.answer.some(a=>!/^\d+$/.test(a)||String(Number(a))!==a||Number(a)>=q.options.length)||q.kind==='single'&&q.answer.length!==1)fail('Invalid choice answer')
  }
 }
 function record(r,type){
  if(!object(r)||!allowedFields(r,[...baseFields,...sectionFields[type]]))fail('Invalid '+type+' fields')
  internal(r.id)
  if(r.type!==type||!canonicalPublicId(r.publicId)||pubs.has(r.publicId)||!isSlug(r.slug)||!text(r.title,240,true)||!text(r.summary,320)||!text(r.markdown,limits.markdown)||!states.includes(r.publication)||r.visibility!=='development'||!['open','authenticated'].includes(r.access)||!Array.isArray(r.classification)||r.classification.length>limits.classificationCount||new Set(r.classification).size!==r.classification.length||r.classification.some(c=>!text(c,limits.classificationLength,true)||c!==c.trim())||(r.assetId!==undefined&&!assets.has(r.assetId)))fail('Invalid '+type+' '+r.publicId)
  if (type === 'article' && r.publication === 'published') {
    const draft = edition(r.markdown)
    if (!draft.text.trim() || !classify(r.classification).valid) fail('Article requires text and a category')
    const blocks = referenceBlocks(draft.text)
    if (blocks.some(block => block.kind === 'code' && block.language === 'visual')) fail('Invalid visual specification')
    if (blocks.some(block => block.kind === 'figure' && !block.caption.trim())) fail('Article figures require a caption and credit')
    if (draft.problems.length) fail(draft.problems.join(', '))
    if (r.access !== 'open' && /!\[/.test(draft.text)) fail('Protected articles require private media')
  }
  pubs.add(r.publicId)
  if(pubs.size>limits.records)fail('Dataset limit exceeded')
  for(const field of ['solutionMarkdown','notesMarkdown'])if(!optional(r,field,limits.markdown))fail('Invalid optional content section')
  for(const field of ['language','level','format'])if(!optional(r,field,120))fail('Invalid catalogue metadata')
  if(r.cancelled!==undefined&&typeof r.cancelled!=='boolean')fail('Invalid cancellation state')
  if(r.practice!==undefined)practice(r.practice,type)
  if(type==='webinar'){
   if(!date(r.startsAt)||!date(r.endsAt)||Date.parse(r.endsAt)<=Date.parse(r.startsAt)||!text(r.timeZone,120,true))fail('Invalid webinar times or time zone')
   new Intl.DateTimeFormat('en',{timeZone:r.timeZone})
  }
  if(type==='course'){
   if(r.access!=='open'||!Array.isArray(r.modules))fail('Invalid course')
   for(const m of r.modules){
    if(!object(m)||!allowedFields(m,['id','title','publication','lessons']))fail('Invalid module fields')
    internal(m.id)
    if(++moduleCount>limits.modules||!text(m.title,240,true)||!states.includes(m.publication)||!Array.isArray(m.lessons))fail('Invalid module')
    for(const l of m.lessons)record(l,'lesson')
   }
   if(r.publication==='published'&&!r.modules.some(m=>m.publication==='published'&&m.lessons.some(l=>l.publication==='published')))fail('Published course requires a published lesson')
  }
 }
 for(const [group,type] of Object.entries(groups))for(const r of pkg[group])record(r,type)
 return pkg
}
const all=p=>Object.keys(groups).flatMap(g=>p[g].flatMap(r=>r.type==='course'?[r,...r.modules.flatMap(m=>m.lessons)]:[r]))
export function statusChange(pkg,id,state){if(!states.includes(state))fail('Invalid status');const r=all(pkg).find(x=>x.publicId===id)||pkg.courses.flatMap(c=>c.modules).find(m=>m.id===id);if(!r)fail('Unknown identity');r.publication=state;return pkg}
export function createRecord(pkg,group,title,slug){if(!Object.hasOwn(groups,group)||!text(title,240,true)||!isSlug(slug))fail('Provide group, title and valid slug');const r={id:uuidv7(),publicId:randomUUID(),type:groups[group],title,slug,summary:'',markdown:'',classification:[],publication:'draft',visibility:'development',access:'open'};if(group==='courses')r.modules=[];if(group==='webinars')fail('Create webinar draft in package with explicit start/end/time zone');pkg[group].push(r);return r}
async function apply(pkg){
 if(!consistentDatabasePair(process.env)||process.env.SKILLOR_D005_PUBLISH_CONFIRM!=='development'||new URL(process.env.DIRECT_URL).hostname!==process.env.SKILLOR_D005_DEVELOPMENT_HOST)fail('Refusing write: verified matching development database URLs and explicit environment confirmation required')
 const {PrismaClient}=await import('@prisma/client');const db=new PrismaClient()
 try{await db.$transaction(async tx=>{
  // Coordinate with the cutover before choosing a storage generation.
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(705010) IS NULL AS locked`
  const [reconstruction]=await tx.$queryRaw`SELECT to_regclass('public.skillor_discovery') IS NOT NULL AS ready`
  if(reconstruction?.ready){await publishReconstructed(tx,pkg,groups);return}
  const [guard]=await tx.$queryRaw`SELECT to_regnamespace('skillor_d005_review') IS NOT NULL AS ready`;if(!guard?.ready)fail('Isolated schema not provisioned')
  const schema='skillor_d005_review'
  // Coordinate concurrent local publishes without touching other schemas.
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(705005) IS NULL AS lock_acquired`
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
 },{timeout:30000,isolationLevel:'Serializable'});console.log('D005 package applied transactionally')}finally{await db.$disconnect()}
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
 const [command,file,...args]=process.argv.slice(2);if(!file)fail('Usage: publish.mjs <validate|preview|create|publish|unpublish|archive|apply> <package.json> [arguments]')
 const p=validate(JSON.parse(readFileSync(file,'utf8')))
 if(command==='validate')console.log('Valid package: '+all(p).length+' records')
 else if(command==='preview'){for(const r of all(p).filter(r=>!args[0]||r.publicId===args[0]))console.log(r.type+' | '+r.publication+' | '+r.title+'\n'+JSON.stringify(r.type === 'article' ? {...edition(r.markdown),blocks:referenceBlocks(edition(r.markdown).text)} : referenceBlocks(r.markdown),null,2))}
 else if(command==='create'){createRecord(p,args[0],args[1],args[2]);writeFileSync(file,JSON.stringify(validate(p),null,2)+'\n')}
 else if(['publish','unpublish','archive'].includes(command)){statusChange(p,args[0],{publish:'published',unpublish:'draft',archive:'archived'}[command]);writeFileSync(file,JSON.stringify(validate(p),null,2)+'\n')}
 else if(command==='apply')await apply(p)
 else fail('Unknown command')
}
