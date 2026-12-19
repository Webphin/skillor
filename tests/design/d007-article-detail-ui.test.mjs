import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const detail = readFileSync(new URL('../../app/components/ContentDetail.vue',import.meta.url),'utf8')

test('D007 article detail renders actual editorial metadata only for articles',()=>{
 assert.match(detail,/section==='articles'&&'readingMinutes' in resolved/)
 assert.match(detail,/\{\{resolved\.readingMinutes\}\} min read/)
 assert.match(detail,/section==='articles'&&'articleReferences' in resolved&&resolved\.articleReferences\.length/)
 assert.match(detail,/rel="noopener noreferrer"/)
 assert.match(detail,/aria-labelledby="article-references-title"/)
})
