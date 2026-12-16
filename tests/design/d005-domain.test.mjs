import test from 'node:test'
import assert from 'node:assert/strict'
import {validateCourse,validateClassification,curriculum,classroom,suggestions,assertSameIdentity,visible} from '../../shared/content/d005.ts'
const id=n=>'0193d001-0000-7000-8000-'+String(n).padStart(12,'0')
const pub=n=>'0193d001-0000-4000-8000-'+String(n).padStart(12,'0')
const identity=(n,title)=>({id:id(n),publicId:pub(n),slug:title.toLowerCase().replaceAll(' ','-'),title})
const live={publication:'published',visibility:'development',publishedAt:'2026-12-01T00:00:00Z'}
const lesson=(n,title,order,access='authenticated')=>({...identity(n,title),...live,moduleId:id(2),order,access,markdown:'Protected lesson text'})
const course={...identity(1,'Sample course'),...live,kind:'course',summary:'Introduction',categoryIds:[id(20)],tags:['skills'],modules:[{...live,id:id(2),courseId:id(1),title:'Module',order:1,lessons:[lesson(4,'Second lesson',2),lesson(3,'First lesson',1,'open'),{...lesson(5,'Draft lesson',3),publication:'draft',publishedAt:null}]}]}
test('ordered curriculum has no draft or protected body; development content stays isolated',()=>{
 validateCourse(course)
 assert.deepEqual(curriculum(course),[])
 const rows=curriculum(course,true)[0].lessons
 assert.deepEqual(rows.map(l=>l.title),['First lesson','Second lesson'])
 assert.doesNotMatch(JSON.stringify(rows),/Protected lesson text/)
 assert.equal(classroom(course,pub(4),false,true).status,'sign-in')
 assert.equal(classroom(course,pub(4),true,true).previous.publicId,pub(3))
 assert.equal(classroom(course,pub(5),true,true).status,'not-found')
 assert.equal(classroom(course,pub(3),false,true).status,'ready')
})
test('course membership, order and immutable identities are validated',()=>{
 assert.throws(()=>validateCourse({...course,modules:[{...course.modules[0],courseId:id(7)}]}))
 assert.throws(()=>validateCourse({...course,modules:[{...course.modules[0],lessons:[lesson(3,'A',1),lesson(4,'B',1)]}]}))
 assert.doesNotThrow(()=>assertSameIdentity(course,{...course,slug:'new-title'}))
 assert.throws(()=>assertSameIdentity(course,{...course,publicId:pub(9)}))
})
test('classifications are independent and suggestions never cross content systems',()=>{
 validateClassification(course,[{id:id(20),domain:'course',name:'Skills'}])
 assert.throws(()=>validateClassification(course,[{id:id(20),domain:'article',name:'Skills'}]))
 assert.throws(()=>validateClassification(course,[{id:id(20),domain:'course',name:'Skills',parentId:id(20)}]))
 const article={...identity(9,'Other article'),...live,kind:'article',summary:'Article',categoryIds:course.categoryIds,tags:course.tags,markdown:'not public metadata'}
 const other={...course,...identity(8,'Other course')}
 assert.deepEqual(suggestions(course,[article,other],true).map(x=>x.title),['Other course'])
 assert.deepEqual(suggestions(course,[article,other]),[])
 assert.equal(visible({...live,publication:'draft'},true),false)
})

test('draft or archived module hides every child; a published course requires useful material',()=>{
 const hidden={...course.modules[0],publication:'draft',publishedAt:null}
 const draft={...course,publication:'draft',publishedAt:null,modules:[]}
 assert.doesNotThrow(()=>validateCourse(draft))
 assert.throws(()=>validateCourse({...course,modules:[hidden]}),/visible lesson/)
 assert.deepEqual(curriculum({...course,modules:[hidden]},true),[])
 assert.equal(classroom({...course,modules:[hidden]},pub(3),true,true).status,'not-found')
 const archived={...hidden,publication:'archived'}
 assert.deepEqual(curriculum({...course,modules:[archived]},true),[])
 const reviewed={...course,visibility:'reviewed',modules:[{...course.modules[0],visibility:'development'}]}
 assert.throws(()=>validateCourse(reviewed),/visible lesson/)
})
test('navigation skips hidden modules and respects published order across groups',()=>{
 const next={...course.modules[0],id:id(10),order:3,title:'Next',lessons:[{...lesson(11,'Third lesson',1),moduleId:id(10)}]}
 const hidden={...course.modules[0],id:id(12),order:2,title:'Hidden',publication:'draft',publishedAt:null,lessons:[{...lesson(13,'Hidden lesson',1),moduleId:id(12)}]}
 const expanded={...course,modules:[next,hidden,course.modules[0]]}
 validateCourse(expanded)
 assert.deepEqual(curriculum(expanded,true).map(x=>x.title),['Module','Next'])
 assert.equal(classroom(expanded,pub(4),true,true).next.publicId,pub(11))
 assert.equal(classroom(expanded,pub(13),true,true).status,'not-found')
})
