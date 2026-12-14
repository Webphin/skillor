import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const root='http://127.0.0.1:3000'
const records=JSON.parse(readFileSync('content/development/d004-reference.json','utf8'))
async function get(path){const r=await fetch(root+path,{redirect:'manual'});assert.equal(r.status,200,path);return r.json()}
const list=await get('/api/v1/discovery')
assert.equal(list.status,'ready');assert.ok(list.total>=records.length);assert.ok(list.items.length<=20)
for(const kind of ['course','lesson','article','career','project','webinar','resource']){
 const r=await get('/api/v1/discovery?type='+kind)
 assert.ok(r.total>0,kind);assert.ok(r.items.every(x=>x.type===kind&&Object.keys(x).sort().join(',')==='summary,title,type,url'),kind)
}
const category=await get('/api/v1/discovery?scope=articles&category=Finance')
assert.ok(category.total>0&&category.items.every(x=>x.type==='article'))
assert.ok(category.categories.includes('Operations'))
const previous=await get('/api/v1/discovery?scope=webinars&eventStatus=previous')
assert.ok(previous.total>0&&previous.items.every(x=>x.type==='webinar'))
const next=await get('/api/v1/discovery?page=2')
assert.ok(next.items.length>0);assert.ok(next.items.every(x=>!list.items.some(y=>y.url===x.url)))
const article=records.find(x=>x.type==='article'&&x.access==='open')
const detail=(section,r,extra='')=>'/api/v1/discovery-detail?section='+section+'&publicId='+r.publicId+'&slug='+r.slug+extra
const a=await get(detail('articles',article));assert.equal(a.status,'found');assert.ok(a.markdown);assert.ok(a.breadcrumbs.length>=3)
const old=await get(detail('articles',{...article,slug:'old-title'}));assert.equal(old.status,'redirect')
const lesson=records.find(x=>x.type==='lesson'&&x.access==='authenticated')
const course=records.find(x=>x.publicId===lesson.coursePublicId)
const l=await get(detail('learn',lesson,'&coursePublicId='+course.publicId+'&courseSlug='+course.slug))
assert.equal(l.status,'sign-in');assert.ok(!('body'in l)&&!('markdown'in l))
const resource=records.find(x=>x.type==='resource'&&x.download)
assert.equal((await fetch(root+'/api/v1/review-download?id='+resource.publicId)).status,401)
const webinar=records.find(x=>x.type==='webinar'&&x.eventStatus==='upcoming')
const denied=await fetch(root+'/api/v1/review-webinar-registration',{method:'POST',headers:{origin:process.env.NUXT_AUTH0_APP_BASE_URL||'https://'+process.env.CODESPACE_NAME+'-3000.'+process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN,'x-skillor-review-action':'1','content-type':'application/json'},body:JSON.stringify({publicId:webinar.publicId})})
assert.equal(denied.status,401)
console.log('D004_DATABASE_DISCOVERY_VERIFIED')
