import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {scopedSearch} from '../../shared/site/d005-content.ts'
import {searchRecords,normalizeSearch} from '../../shared/site/discovery.ts'

const directory=readFileSync(new URL('../../app/components/SectionDirectory.vue',import.meta.url),'utf8')
const closingCta=readFileSync(new URL('../../app/components/AppClosingCta.vue',import.meta.url),'utf8')
const body=readFileSync(new URL('../../app/components/ReferenceBody.vue',import.meta.url),'utf8')

test('D007 featured article is sourced from published search, not a hardcoded mock',()=>{
 assert.match(directory,/results\.value\?\.status==='ready'/)
 assert.match(directory,/results\.value\.items\.length>1/)
 assert.match(directory,/results\.value\.items\[0\]/)
 assert.match(directory,/results\.value\.items\.slice\(1\)/)
 assert.match(directory,/v-if="articleFeatured"/)
 assert.match(directory,/v-for="item in directoryItems"/)
})
test('D007 article navigation supports mobile disclosure and unique accessible controls',()=>{
 assert.match(body,/const mobileContentsOpen=ref\(false\)/)
 assert.match(body,/:aria-expanded="mobileContentsOpen"/)
 assert.match(body,/:aria-controls="contentsId"/)
 assert.match(body,/:id="contentsId"/)
 assert.match(body,/@click="dismissContents\(\)"/)
})

test('D007 category overview uses available categories and real filtered navigation',()=>{
 assert.match(directory,/section==='articles'&&categories\.length/)
 assert.match(directory,/v-for="c in categories"/)
 assert.match(directory,/query:\{category:c\}/)
 assert.match(directory,/article-category-grid/)
})

test('D007 outline preserves nested headings and accessible mobile dismissal',()=>{
 assert.match(body,/b\.level===3/)
 assert.match(body,/reference-contents-subheading/)
 assert.match(body,/event\.key==='Escape'/)
 assert.match(body,/mobileTrigger\.value\?\.focus\(\)/)
 assert.match(body,/reference-mobile-backdrop/)
 assert.match(body,/reference-contents-close/)
 assert.match(body,/reference-contents--open\{position:fixed/)
})

test('D007 article sorting orders real publication timestamps and supports title A–Z',()=>{
 const records=[
  {type:'article',publicId:'11111111-1111-4111-8111-111111111111',slug:'alpha',title:'Alpha',summary:'First',classification:['Finance'],publication:'published',visibility:'reviewed',access:'open',publishedAt:'2026-01-01T00:00:00Z'},
  {type:'article',publicId:'22222222-2222-4222-8222-222222222222',slug:'zulu',title:'Zulu',summary:'Second',classification:['Finance'],publication:'published',visibility:'reviewed',access:'open',publishedAt:'2026-12-01T00:00:00Z'}
 ]
 const latest=searchRecords(records,normalizeSearch({},'articles'))
 assert.deepEqual(latest.items.map(x=>x.title),['Zulu','Alpha'])
 const alphabetic=searchRecords(records,normalizeSearch({sort:'title'},'articles'))
 assert.deepEqual(alphabetic.items.map(x=>x.title),['Alpha','Zulu'])
 assert.equal(normalizeSearch({sort:'bogus'},'articles').sort,undefined)
 assert.equal(normalizeSearch({sort:'title'},'careers').sort,undefined)
 assert.match(directory,/id="article-sort"/)
 assert.match(directory,/Latest first/)
})

test('D007 article directory metadata is derived from its own published record',()=>{
 const record={type:'article',publicId:'11111111-1111-4111-8111-111111111111',slug:'cash-flow',title:'Cash Flow',summary:'Understand timing',classification:['Finance','Accounting'],publication:'published',visibility:'reviewed',access:'open',publishedAt:'2026-11-01T00:00:00Z',markdown:'## Introduction\n\nA real explanation of cash flows and working capital.'}
 const result=scopedSearch([record],normalizeSearch({},'articles'))
 const detail=result.directoryDetails[result.items[0].url]
 assert.deepEqual(detail.categories,['Finance','Accounting'])
 assert.equal(detail.readingMinutes,1)
 assert.equal(detail.publishedAt,record.publishedAt)
 assert.equal(result.categoryCounts.Finance,1)
 assert.equal(result.categoryCounts.Accounting,1)
 assert.match(directory,/categories\?\.join/)
 assert.match(directory,/readingMinutes/)
})

test('D007 subject counts exclude drafts and count multi-category records once',()=>{
 const common={type:'article',summary:'Editorial',visibility:'reviewed',access:'open'}
 const published={...common,publicId:'11111111-1111-4111-8111-111111111111',slug:'one',title:'One',classification:['Finance','Finance','Accounting'],publication:'published'}
 const draft={...common,publicId:'22222222-2222-4222-8222-222222222222',slug:'draft',title:'Draft',classification:['Finance'],publication:'draft'}
 const page=searchRecords([published,draft],normalizeSearch({},'articles'))
 assert.equal(page.total,1)
 assert.equal(page.categoryCounts.Finance,1)
 assert.equal(page.categoryCounts.Accounting,1)
})

test('D007 educational image viewer provides native modal, accessible zoom and close',()=>{
 assert.match(body,/<dialog ref="imageViewer"/)
 assert.match(body,/showModal\(\)/)
 assert.match(body,/aria-label="Zoom in"/)
 assert.match(body,/aria-label="Zoom out"/)
 assert.match(body,/figureZoom\.value=Math\.min\(3,Math\.max\(1,/)
 assert.match(body,/@close="handleFigureClosed"/)
 assert.match(body,/figureTrigger\.value\?\.focus/)
 assert.match(body,/reference-image-scroll\{max-height:70vh;overflow:auto/)
})

test('D007 code examples provide copy control and accessible status',()=>{
 assert.match(body,/navigator\.clipboard\.writeText\(text\)/)
 assert.match(body,/aria-label="'Copy code example '/)
 assert.match(body,/codeCopyMessage/)
 assert.match(body,/role="status"/)
 assert.match(body,/reference-code-example pre\{margin:0;padding:1rem;overflow-x:auto/)
})

test('D007 reading progress is bounded, accessible and respects reduced motion',()=>{
 assert.match(body,/aria-label="Article reading progress"/)
 assert.match(body,/const content=articleRoot.value/)
 assert.match(body,/ref="articleRoot" class="reference-body"/)
 assert.match(body,/:aria-valuenow="readingProgress"/)
 assert.match(body,/Math\.min\(100,Math\.max\(0,/)
 assert.match(body,/window\.addEventListener\('resize',updateReadingProgress\)/)
 assert.match(body,/window\.removeEventListener\('resize',updateReadingProgress\)/)
 assert.match(body,/@media\(prefers-reduced-motion:reduce\)/)
})

test('D007 cumulative browser error recovery uses reliable native homepage navigation',()=>{
 assert.match(closingCta,/<SkButton v-if="error"/)
 assert.match(closingCta,/@click="recoverHome"/)
 assert.match(closingCta,/window.location.assign\('\/'\)/)
})
