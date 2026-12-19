import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import pkg from '../../content/development/d005-content.json' with {type:'json'}
import {flatten,metadata,scopedSearch,detailPayload,practiceQuestions,checkPractice,webinarState} from '../../shared/site/d005-content.ts'
import {resolveDetail,normalizeSearch} from '../../shared/site/discovery.ts'
import {validReviewAction} from '../../shared/site/d005-origin.ts'
import {inlineTokens,referenceBlocks} from '../../shared/site/reference-markdown.ts'
import {validate,statusChange,createRecord} from '../../engineering/d005/publish.mjs'
const rows=flatten(pkg),safe=metadata(rows),course=pkg.courses[0],lesson=course.modules[1].lessons[0]
const request={section:'learn',publicId:lesson.publicId,slug:lesson.slug,coursePublicId:course.publicId,courseSlug:course.slug}
test('independent model packages and valid stable identities',()=>{assert.equal(validate(pkg),pkg);assert.equal(rows.length,21);assert.equal(new Set(rows.map(r=>r.publicId)).size,21);assert.equal(pkg.courses.flatMap(c=>c.modules).length,4)})
test('catalogue is course-only; global includes lessons',()=>{assert.equal(scopedSearch(safe,normalizeSearch({},'learn')).total,2);assert.equal(scopedSearch(safe,normalizeSearch({type:'lesson'})).total,5);assert.equal(scopedSearch(safe,normalizeSearch({},'articles')).total,3)})
test('guest and wrong parent cannot resolve protected lesson',()=>{assert.equal(resolveDetail(safe,request,false,true).status,'sign-in');assert.equal(resolveDetail(safe,{...request,coursePublicId:pkg.courses[1].publicId},true,true).status,'not-found');assert.equal(resolveDetail(safe,{...request,slug:'old-slug'},true,true).status,'redirect');assert.equal(resolveDetail(safe,request,true,true).status,'found')})
test('metadata and guest practice payloads never contain protected body or answer',()=>{assert.ok(safe.every(r=>!('markdown' in r)&&!('practice' in r)&&!('assetId' in r)));const publicLesson=rows.find(r=>r.publicId===course.modules[0].lessons[0].publicId);assert.equal(detailPayload(safe,publicLesson,false).questions.length,0);assert.ok(practiceQuestions(lesson.practice).every(q=>!('answer' in q)&&!('explanation' in q)))})
test('all practice types checked on server, malformed inputs rejected',()=>{assert.deepEqual(checkPractice(lesson.practice,'cash-one',['1']),{correct:true,explanation:lesson.practice[0].explanation});assert.equal(checkPractice(lesson.practice,'cash-two',['2','0']).correct,true);assert.equal(checkPractice(lesson.practice,'cash-three',['8000']).correct,true);assert.equal(checkPractice(lesson.practice,'cash-three',['abc']),null);assert.equal(checkPractice(lesson.practice,'cash-one',['00']),null);assert.equal(checkPractice(lesson.practice,'cash-two',['0','0']),null)})
test('ordered module hierarchy and incremental publication',()=>{const result=detailPayload(safe,rows.find(r=>r.publicId===lesson.publicId),true);assert.equal(result.modules.length,2);assert.match(result.previous.url,/profit-and-cash-flow/);const p=structuredClone(pkg);statusChange(p,p.courses[0].modules[0].id,'draft');assert.equal(flatten(p).filter(r=>r.type==='lesson'&&r.coursePublicId===course.publicId).length,1);statusChange(p,p.courses[0].publicId,'archived');assert.equal(flatten(p).filter(r=>r.type==='lesson'&&r.coursePublicId===course.publicId).length,0)})
test('time-derived webinar state and specific origin boundary',()=>{assert.equal(webinarState('2027-01-15T10:00:00Z',Date.parse('2026-12-16')),'upcoming');assert.equal(webinarState('2027-01-15T10:00:00Z',Date.parse('2027-01-16')),'previous');const base='https://review.skillor.in';assert.equal(validReviewAction('https://pr-79-review.skillor.in','pr-79-review.skillor.in','1',base),true);assert.equal(validReviewAction('https://evil.com','pr-79-review.skillor.in','1',base),false);assert.equal(validReviewAction(base,'review.skillor.in','0',base),false)})
test('local workflow preserves identity, creates drafts and rejects invalid schemas',()=>{const p=structuredClone(pkg);const r=createRecord(p,'articles','Draft title','draft-title');assert.equal(r.publication,'draft');validate(p);r.markdown='# Draft article\\n\\nA real learning explanation.';r.summary='An introduction to a real subject';r.classification=['Finance'];statusChange(p,r.publicId,'published');assert.equal(r.publication,'published');assert.equal(r.type,'article');r.publicId=course.publicId;assert.throws(()=>validate(p))})
test('Markdown links remain safe and rich text is inert',()=>{assert.deepEqual(inlineTokens('[bad](javascript:alert)')[0],{kind:'text',text:'bad'});assert.equal(inlineTokens('**bold**')[0].kind,'strong');assert.equal(referenceBlocks('> Note')[0].kind,'callout');assert.equal(referenceBlocks('1. One\n2. Two')[0].ordered,true);assert.equal(referenceBlocks('$$x+y$$')[0].kind,'equation')})

test('protected suggested approach withheld from guests and directory metadata is scoped',()=>{const project=rows.find(r=>r.type==='project'&&r.solutionMarkdown);assert.ok(project);assert.equal(detailPayload(safe,project,false).solutionMarkdown,'');assert.ok(detailPayload(safe,project,true).solutionMarkdown);const results=scopedSearch(safe,normalizeSearch({},'learn'));assert.equal(Object.keys(results.directoryDetails).length,2);assert.ok(Object.values(results.directoryDetails).every(m=>m.lessons>0&&m.modules>0));assert.equal(Object.keys(scopedSearch(safe,normalizeSearch({})).directoryDetails).length,0)})

test('publisher rejects ambiguous identities, invalid fields, blank timezone and unanswerable practice',()=>{
 const cases=[
  p=>{p.articles[0].publicId=p.articles[0].publicId.toUpperCase()},
  p=>{p.articles[0].assetId=false},
  p=>{p.articles[0].classification=['Finance','Finance']},
  p=>{p.articles[0].language='English'},
  p=>{p.webinars[0].timeZone=undefined},
  p=>{p.webinars[0].startsAt='2027-01-01'},
  p=>{p.courses[0].modules[0].title=' '.repeat(250)},
  p=>{p.courses[0].modules[1].lessons[0].practice[0].options=Array.from({length:21},(_,i)=>'Option '+i)},
  p=>{p.courses[0].modules[1].lessons[0].practice[0].stimulus=42},
  p=>{p.courses[0].modules[1].lessons[0].practice[0].id='bad id'}
 ]
 for(const mutate of cases){const p=structuredClone(pkg);mutate(p);assert.throws(()=>validate(p))}
 assert.throws(()=>createRecord(structuredClone(pkg),'constructor','Invalid','invalid'))
})

test('lesson navigation skips unpublished siblings without index drift',()=>{
 const lessonRows=structuredClone(rows)
 const targetCourse=pkg.courses[1]
 const courseLessons=lessonRows.filter(r=>r.type==='lesson'&&r.coursePublicId===targetCourse.publicId)
 assert.equal(courseLessons.length,3)
 courseLessons[1].publication='draft'
 const result=detailPayload(lessonRows,courseLessons[2],true)
 assert.ok(result.previous)
 assert.match(result.previous.url,new RegExp(courseLessons[0].slug+'$'))
 assert.ok(result.modules.every(m=>m.lessons.every(l=>!l.url.endsWith(courseLessons[1].slug))))
})

test('document title defaults and homepage/error titles are explicit',()=>{
 const config=readFileSync(new URL('../../nuxt.config.ts',import.meta.url),'utf8')
 const home=readFileSync(new URL('../../app/pages/index.vue',import.meta.url),'utf8')
 const errorPage=readFileSync(new URL('../../app/error.vue',import.meta.url),'utf8')
 assert.ok(config.includes("title: 'Skillor | Practical Learning and Career Exploration'"))
 assert.ok(home.includes("title: 'Skillor | Understand Business. Build Practical Skills.'"))
 assert.ok(errorPage.includes('Page Not Found | Skillor'))
})

test('D007 related articles require shared classification and published eligibility',()=>{
 const article=rows.find(r=>r.type==='article'&&r.publication==='published')
 assert.ok(article)
 const candidates=structuredClone(rows.filter(r=>r.type==='article'))
 const unrelated={...candidates[0],publicId:'11111111-1111-4111-8111-111111111111',classification:['Unrelated D007'],publication:'published'}
 const unpublished={...candidates[0],publicId:'22222222-2222-4222-8222-222222222222',classification:[...article.classification],publication:'draft'}
 const payload=detailPayload([...candidates,unrelated,unpublished],article,false)
 assert.ok(payload.related.every(r=>r.url!==('/articles/'+unrelated.publicId+'/'+unrelated.slug)))
 assert.ok(payload.related.every(r=>r.url!==('/articles/'+unpublished.publicId+'/'+unpublished.slug)))
 const isolated=detailPayload([article,unrelated],article,false)
 assert.deepEqual(isolated.related,[])
})

test('D007 related ranking prefers multiple matching categories and excludes current record',()=>{
 const current=rows.find(r=>r.type==='article'&&r.publication==='published')
 assert.ok(current)
 const base={...current,classification:['Finance','Business'],publication:'published',visibility:'development'}
 const partial={...base,publicId:'33333333-3333-4333-8333-333333333333',slug:'partial',classification:['Finance'],publishedAt:'2028-01-01T00:00:00Z'}
 const strong={...base,publicId:'44444444-4444-4444-8444-444444444444',slug:'strong',publishedAt:'2026-01-01T00:00:00Z'}
 const payload=detailPayload([{...base,publicId:current.publicId},partial,strong],{...base,publicId:current.publicId},false)
 assert.equal(payload.related.length,2)
 assert.ok(payload.related[0].url.includes(strong.publicId))
 assert.ok(payload.related[1].url.includes(partial.publicId))
})

test('D007 publisher prevents empty published articles but allows empty drafts',()=>{
 const p=structuredClone(pkg)
 const draft=createRecord(p,'articles','New editorial draft','new-editorial-draft')
 assert.equal(validate(p),p)
 statusChange(p,draft.publicId,'published')
 assert.throws(()=>validate(p),/Published article requires non-empty Markdown/)
 draft.markdown='   # Introduction  '
 draft.summary='An introductory article'
 draft.classification=['Finance']
 assert.equal(validate(p),p)
 draft.markdown=''
 statusChange(p,draft.publicId,'draft')
 assert.equal(validate(p),p)
})

test('D007 rejected authoring commands do not partially mutate package',()=>{
 const p=structuredClone(pkg)
 const before=JSON.stringify(p)
 assert.throws(()=>createRecord(p,'webinars','Webinar draft','webinar-draft'),/explicit start\/end/)
 assert.equal(JSON.stringify(p),before)
 assert.throws(()=>createRecord(p,'not-a-section','Invalid','invalid'))
 assert.equal(JSON.stringify(p),before)
 assert.throws(()=>statusChange(p,'00000000-0000-4000-8000-000000000000','published'),/Unknown identity/)
 assert.equal(JSON.stringify(p),before)
})

test('D007 duplicate article authoring is rejected without mutating existing content',()=>{
 const p=structuredClone(pkg)
 const before=JSON.stringify(p)
 assert.throws(()=>createRecord(p,'articles','Duplicate article',p.articles[0].slug),/Duplicate article slug/)
 assert.equal(JSON.stringify(p),before)
})
