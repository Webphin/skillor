import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const directory=readFileSync(new URL('../../app/components/SectionDirectory.vue',import.meta.url),'utf8')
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
})
