import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { systemJourneys, journeyFor } from '../../shared/site/system-journeys.ts'
import { sections } from '../../shared/site/navigation.ts'

test('every approved system has an independently written actionable learning journey',()=>{
  assert.deepEqual(Object.keys(systemJourneys).sort(),sections.map(s=>s.key).sort())
  for(const section of sections){
    const journey=journeyFor(section.key)
    assert.ok(journey.heading.length>20)
    assert.ok(journey.introduction.length>60)
    assert.equal(journey.stages.length,4)
    assert.equal(new Set(journey.stages.map(s=>s.title)).size,4)
    for(const stage of journey.stages){
      assert.ok(stage.title.length>10)
      assert.ok(stage.detail.length>55)
    }
    assert.ok(journey.evidence.length>75)
  }
})
test('all six journeys have distinct methods and avoid invented capabilities',()=>{
  assert.equal(new Set(Object.values(systemJourneys).map(j=>j.heading)).size,6)
  assert.equal(new Set(Object.values(systemJourneys).flatMap(j=>j.stages.map(s=>s.title))).size,24)
  assert.match(systemJourneys.webinars.evidence,/verified event data/)
  assert.match(systemJourneys.careers.evidence,/guarantee/)
})
test('all six landing pages render accessible responsive journey before catalogue',()=>{
  const directory=readFileSync(new URL('../../app/components/SectionDirectory.vue',import.meta.url),'utf8')
  const component=readFileSync(new URL('../../app/components/SystemLearningJourney.vue',import.meta.url),'utf8')
  assert.match(directory,/<SystemLearningJourney :system="section" \/>/)
  assert.ok(directory.indexOf('<SystemLearningJourney')<directory.indexOf('<section class="library"'))
  assert.match(component,/<ol class="journey-steps">/)
  assert.match(component,/:aria-labelledby=/)
  assert.match(component,/@media\(max-width:700px\)/)
})

test('loading state remains responsive, accessible and respects reduced motion',()=>{
  const directory=readFileSync(new URL('../../app/components/SectionDirectory.vue',import.meta.url),'utf8')
  assert.match(directory,/class="catalogue-loading" role="status" aria-live="polite"/)
  assert.match(directory,/aria-label="Loading catalogue results"/)
  assert.match(directory,/class="loading-preview" aria-hidden="true"/)
  assert.match(directory,/@media\(prefers-reduced-motion:reduce\)/)
  assert.match(directory,/\.loading-tile:nth-child\(n\+2\)/)
})

test('review catalogue is transparently marked without development labels',()=>{
  const directory=readFileSync(new URL('../../app/components/SectionDirectory.vue',import.meta.url),'utf8')
  assert.doesNotMatch(directory,/Development reference material/)
  assert.match(directory,/Preview catalogue/)
  assert.match(directory,/Simulated sessions, not live bookings/)
})

test('homepage and content details do not expose development reference jargon',()=>{
  for(const path of ['../../app/pages/index.vue','../../app/components/ContentDetail.vue']){
    const content=readFileSync(new URL(path,import.meta.url),'utf8')
    assert.doesNotMatch(content,/Development reference content|Simulated development session only/)
  }
  const detail=readFileSync(new URL('../../app/components/ContentDetail.vue',import.meta.url),'utf8')
  assert.match(detail,/No real meeting or recording is advertised/)
})

test('homepage has non-blocking responsive featured loading preview',()=>{
  const home=readFileSync(new URL('../../app/pages/index.vue',import.meta.url),'utf8')
  assert.match(home,/class="featured-loading" role="status" aria-live="polite"/)
  assert.match(home,/class="featured-preview" aria-hidden="true"/)
  assert.match(home,/@media\(max-width:700px\)/)
  assert.doesNotMatch(home,/Loading available material…/)
})

test('article introduction occupies full canvas above the reading sidebar',()=>{
  const detail=readFileSync(new URL('../../app/components/ContentDetail.vue',import.meta.url),'utf8')
  assert.match(detail,/\.article :deep\(\.sk-section-heading\),\s*\.article-meta,\s*\.article \.reference-caption \{ max-width:100%; margin-inline:0; \}/)
  assert.doesNotMatch(detail,/\.article:has\(\.spread\) :deep\(\.sk-section-heading\)/)
})

test('each of the six systems includes an original actionable exercise and self-check',async()=>{
  const {systemExercises}=await import('../../shared/site/system-exercises.ts')
  assert.deepEqual(Object.keys(systemExercises).sort(),Object.keys(systemJourneys).sort())
  for(const exercise of Object.values(systemExercises)){
    assert.ok(exercise.title.length>20)
    assert.ok(exercise.prompt.length>130)
    assert.ok(exercise.selfCheck.length>130)
  }
  const component=readFileSync(new URL('../../app/components/SystemLearningJourney.vue',import.meta.url),'utf8')
  assert.match(component,/systemExercises\[props\.system\]/)
  assert.match(component,/<details><summary>Check your reasoning<\/summary>/)
  assert.match(component,/\.journey-exercise summary\{[^}]*min-height:44px/)
})

test('numerical learning exercises have correct independently recomputed answers',async()=>{
  const {systemExercises}=await import('../../shared/site/system-exercises.ts')
  const grossProfit=80000-52000
  assert.equal(grossProfit,28000)
  assert.equal(80000-(52000+4000),24000)
  assert.match(systemExercises.courses.selfCheck,/₹28,000 initially and ₹24,000/)
  const breakEven=Math.ceil(6000/(200-120))
  assert.equal(breakEven,75)
  assert.match(systemExercises.projects.selfCheck,/75/)
  assert.equal(12500/50000,0.25)
  assert.match(systemExercises.resources.selfCheck,/25%/)
  assert.match(systemExercises.resources.selfCheck,/Dividing by zero is undefined/)
})

test('slow navigation receives accessible feedback without flashing on fast routes',()=>{
  const app=readFileSync(new URL('../../app/app.vue',import.meta.url),'utf8')
  const status=readFileSync(new URL('../../app/components/AppNavigationStatus.vue',import.meta.url),'utf8')
  assert.match(app,/<AppNavigationStatus\s*\/>/)
  assert.match(status,/router\.beforeEach/)
  assert.match(status,/router\.afterEach\(reset\)/)
  assert.match(status,/router\.onError\(reset\)/)
  assert.match(status,/setTimeout\(\(\) => \{ navigating\.value = true \}, 180\)/)
  assert.match(status,/role="status" aria-live="polite" aria-atomic="true"/)
  assert.match(status,/@media\(prefers-reduced-motion:reduce\)/)
  assert.match(status,/onUnmounted\(\(\) =>/)
})

test('catalogue fetch fails visibly instead of waiting forever and cancels obsolete queries',()=>{
  const directory=readFileSync(new URL('../../app/components/SectionDirectory.vue',import.meta.url),'utf8')
  assert.match(directory,/useLazyFetch\('\/api\/v1\/discovery'/)
  assert.match(directory,/timeout: 12000/)
  assert.match(directory,/dedupe: 'cancel'/)
  assert.match(directory,/v-else-if="!page" class="catalogue-state" role="alert"/)
  assert.match(directory,/@click="refresh\(\)"/)
})

test('homepage featured loading has a bounded wait and an actionable failure state',()=>{
  const home=readFileSync(new URL('../../app/pages/index.vue',import.meta.url),'utf8')
  assert.match(home,/timeout: 12000/)
  assert.match(home,/dedupe: 'cancel'/)
  assert.ok(home.includes(`v-else-if="error || data?.status === 'unavailable'" class="content-placeholder" role="alert"`))
  assert.match(home,/@click="refresh\(\)"/)
})

test('error-page recovery uses a real homepage link, not an error-state button',()=>{
  const cta=readFileSync(new URL('../../app/components/AppClosingCta.vue',import.meta.url),'utf8')
  const browser=readFileSync(new URL('../../engineering/verify-d002-browser.mjs',import.meta.url),'utf8')
  assert.ok(cta.includes('<a v-if="error" href="/" class="sk-button sk-button--prominent closing-cta-button">'))
  assert.doesNotMatch(cta,/@click="clearError/)
  assert.match(browser,/await assertClosingCta\('\/'\)/)
})

test('course and resource detail use full editorial canvas instead of narrow bordered cards',()=>{
  const detail=readFileSync(new URL('../../app/components/ContentDetail.vue',import.meta.url),'utf8')
  assert.ok(detail.includes("section==='courses'||section==='resources'?'standard'"))
  assert.ok(detail.includes("'course-detail':section==='courses'&&!lesson"))
  assert.ok(detail.includes("'resource-detail':section==='resources'"))
  assert.match(detail,/\.course-detail \.detail-main, \.resource-detail \.detail-main \{[\s\S]*?border: 0;/)
  assert.match(detail,/\.course-detail \.curriculum-module \{[\s\S]*?border-inline: 0;/)
  assert.match(detail,/\.course-detail \.detail-hero-actions \{[\s\S]*?flex-wrap: wrap;/)
})

test('course section navigation targets real overview, curriculum and optional practice sections',()=>{
  const detail=readFileSync(new URL('../../app/components/ContentDetail.vue',import.meta.url),'utf8')
  assert.match(detail,/aria-label="Course sections"/)
  assert.match(detail,/href="#course-overview"[^>]*>Overview/)
  assert.match(detail,/href="#curriculum-title"[^>]*>Curriculum/)
  assert.match(detail,/v-if="'hasPractice' in resolved&&resolved\.hasPractice" href="#course-practice"/)
  assert.match(detail,/:id="section==='courses'&&!lesson\?'course-overview':undefined"/)
  assert.match(detail,/:id="section==='courses'&&!lesson\?'course-practice':undefined"/)
  assert.match(detail,/#course-overview, #curriculum-title, #course-practice \{/)
  assert.doesNotMatch(detail,/href="#course-reviews"/)
})

test('course navigation scrolls smoothly without overriding reduced-motion preferences',()=>{
  const detail=readFileSync(new URL('../../app/components/ContentDetail.vue',import.meta.url),'utf8')
  assert.match(detail,/function jumpToCourseSection\(event: MouseEvent, id: string\)/)
  assert.match(detail,/window\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches \? 'auto' : 'smooth'/)
  for(const id of ['course-overview','curriculum-title','course-practice']){
    assert.ok(detail.includes("@click=\"jumpToCourseSection($event,'"+id+"')\""))
  }
  assert.match(detail,/history\.replaceState\(history\.state, '', '#' \+ id\)/)
  assert.match(detail,/target\.focus\(\{ preventScroll: true \}\)/)
  assert.match(detail,/target\.addEventListener\('blur', \(\) => target\.removeAttribute\('tabindex'\), \{ once: true \}\)/)
})

test('detail and session requests have finite timeouts and deterministic deduplication',()=>{
  const detail=readFileSync(new URL('../../app/components/ContentDetail.vue',import.meta.url),'utf8')
  assert.match(detail,/useFetch\('\/api\/v1\/discovery-detail',\{query:request,timeout:12000,dedupe:'cancel'\}\)/)
  assert.match(detail,/useLazyFetch\('\/api\/v1\/review-session',\{/)
  assert.match(detail,/key:'review-account-status',server:false,timeout:8000,dedupe:'defer'/)
  assert.match(detail,/watch\(\[session,sessionError,sessionStatus\],/)
  assert.match(detail,/if\(requestError \|\| state === 'error'\) account\.value = false/)
  assert.match(detail,/account\.value = value\.signedIn === true/)
  assert.match(detail,/if\(error\.value\)throw createError/)
  assert.match(detail,/statusCode:error\.value\.statusCode===404\?404:503/)
})

test('slow navigation announces continued loading and clears both timers on completion',()=>{
  const nav=readFileSync(new URL('../../app/components/AppNavigationStatus.vue',import.meta.url),'utf8')
  assert.match(nav,/pending = setTimeout\(\(\) => \{ navigating\.value = true \}, 180\)/)
  assert.match(nav,/longWait = setTimeout\(\(\) => \{ takingLonger\.value = true \}, 3000\)/)
  assert.match(nav,/if \(longWait !== undefined\) clearTimeout\(longWait\)/)
  assert.match(nav,/takingLonger\.value = false/)
  assert.match(nav,/Still loading this page…/)
  assert.match(nav,/removeAfter = router\.afterEach\(reset\)/)
  assert.match(nav,/removeError = router\.onError\(reset\)/)
})

test('catalogue loading offers long-wait guidance without leaking timers',()=>{
  const directory=readFileSync(new URL('../../app/components/SectionDirectory.vue',import.meta.url),'utf8')
  assert.match(directory,/const catalogueTakingLonger = ref\(false\)/)
  assert.match(directory,/watch\(status, state => \{/)
  assert.match(directory,/catalogueWaitTimer = setTimeout\(\(\) => \{ catalogueTakingLonger\.value = true \}, 3000\)/)
  assert.match(directory,/if \(catalogueWaitTimer !== undefined\) clearTimeout\(catalogueWaitTimer\)/)
  assert.match(directory,/onUnmounted\(\(\) => \{/)
  assert.match(directory,/You can continue reading the guide while results load\./)
})

test('About page has a responsive six-system grid and navigable educational sections',()=>{
  const page=readFileSync(new URL('../../app/components/SupportingPage.vue',import.meta.url),'utf8')
  assert.match(page,/:width="page==='about'\?'standard':'focused'"/)
  assert.match(page,/aria-label="About Skillor sections"/)
  for(const id of ['purpose-title','formats-title','approach-title','independent-judgement-title']){
    assert.ok(page.includes('href="#'+id+'"'))
  }
  assert.match(page,/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/)
  assert.match(page,/@media\(max-width:35rem\)/)
  assert.match(page,/const unpublished = computed\(\(\) => props\.page !== 'about'\)/)
})

test('global header session lookup is nonblocking and fails closed',()=>{
  const header=readFileSync(new URL('../../app/components/AppHeader.vue',import.meta.url),'utf8')
  assert.match(header,/await useLazyFetch\('\/api\/v1\/review-session',\{/)
  assert.match(header,/key:'review-account-status',server:false,timeout:8000,dedupe:'defer'/)
  assert.match(header,/watch\(\[data,error,status\]/)
  assert.match(header,/account\.value=!requestError&&state!=='error'&&value\?\.signedIn===true/)
  assert.doesNotMatch(header,/await useFetch\('\/api\/v1\/review-session'/)
})
