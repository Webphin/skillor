import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const detail = readFileSync(new URL('../../app/components/ContentDetail.vue',import.meta.url),'utf8')

test('D007 article detail renders actual editorial metadata only for articles',()=>{
 assert.match(detail,/section==='articles'[\s\S]*?'readingMinutes' in resolved/)
 assert.match(detail,/\{\{resolved\.readingMinutes\}\} min read/)
 assert.match(detail,/section==='articles'&&'articleReferences' in resolved&&resolved\.articleReferences\.length/)
 assert.match(detail,/rel="noopener noreferrer"/)
 assert.match(detail,/aria-labelledby="article-references-title"/)
})

test('D007 share action copies the canonical current URL with accessible feedback',()=>{
 assert.match(detail,/async function shareArticle\(\)/)
 assert.match(detail,/navigator\.clipboard\.writeText\(window\.location\.href\)/)
 assert.match(detail,/role="status"\>\{\{articleShareStatus\}\}/)
 assert.match(detail,/@click="shareArticle"/)
})

test('D007 related article cards reuse eligible same-system result data',()=>{
 assert.match(detail,/section==='articles'[^\n]*class="article-related-grid"/)
 assert.match(detail,/v-for="item in resolved\.related"/)
 assert.match(detail,/\{\{item\.summary\}\}/)
 assert.match(detail,/class="article-related-action"/)
})

test('D007 reader displays publication date, genuine subjects and source provenance',()=>{
 assert.match(detail,/resolved\.articleCategories\.join\(' · '\)/)
 assert.match(detail,/publishedDate\(resolved\.articlePublishedAt\)/)
 assert.match(detail,/sourceHostname\(reference\.url\)/)
})
