import test from 'node:test'
import assert from 'node:assert/strict'
import {orderedReferenceCurriculum,normalizeSearch,searchRecords,resolveDetail} from '../../shared/site/discovery.ts'
const id=n=>String(n).padStart(8,'0')+'-e29b-41d4-a716-446655440000'
const common={summary:'Safe public summary',classification:['Finance'],publication:'published',visibility:'development',access:'open'}
const c={...common,type:'course',publicId:id(1),slug:'course',title:'Course',modules:[
 {title:'First module',lessons:[id(5),id(4),id(3),id(2),...Array.from({length:12},(_,i)=>id(i+6))]},
 {title:'Draft module',publication:'draft',lessons:[id(18)]},
 {title:'Second module',lessons:[id(19)]}
]}
const lesson=(n,extra={})=>({...common,type:'lesson',publicId:id(n),coursePublicId:c.publicId,slug:'lesson-'+n,title:'Lesson '+n,access:'authenticated',body:'PRIVATE BODY',...extra})
const rows=[c,...Array.from({length:19},(_,i)=>lesson(i+2)),lesson(20,{coursePublicId:id(90)})].reverse()
test('complete curriculum follows authored module and lesson order, even beyond 12 lessons',()=>{
 const result=orderedReferenceCurriculum(c,rows,true)
 assert.deepEqual(result.map(m=>m.title),['First module','Second module'])
 assert.equal(result[0].lessons.length,16)
 assert.equal(result[0].lessons[0].title,'Lesson 5')
 assert.equal(result[0].lessons.at(-1).title,'Lesson 17')
 assert.equal(result[1].lessons[0].title,'Lesson 19')
 assert.doesNotMatch(JSON.stringify(result),/PRIVATE BODY/)
 assert.deepEqual(orderedReferenceCurriculum(c,rows),[])
})
test('draft module, unlisted and wrong-course lessons are not searchable or retrievable',()=>{
 const search=searchRecords(rows,normalizeSearch({type:'lesson'},'learn'),true)
 assert.equal(search.total,17)
 assert.ok(!search.items.some(x=>['Lesson 18','Lesson 20'].includes(x.title)))
 for(const n of [18,20]){
  const request={section:'learn',publicId:id(n),slug:'lesson-'+n,coursePublicId:c.publicId,courseSlug:c.slug}
  assert.equal(resolveDetail(rows,request,true,true).status,'not-found')
 }
 const protectedRequest={section:'learn',publicId:id(5),slug:'lesson-5',coursePublicId:c.publicId,courseSlug:c.slug}
 assert.equal(resolveDetail(rows,protectedRequest,false,true).status,'sign-in')
 assert.equal(resolveDetail(rows,protectedRequest,true,true).status,'found')
})
test('unpublished lessons and duplicate references are excluded from ordered outline',()=>{
 const draft={...lesson(5),publication:'draft'}
 const duplicate={...c,modules:[{title:'Module',lessons:[id(5),id(4),id(4),id(100)]}]}
 const outline=orderedReferenceCurriculum(duplicate,[duplicate,draft,lesson(4)],true)
 assert.deepEqual(outline[0].lessons.map(x=>x.title),['Lesson 4'])
})
