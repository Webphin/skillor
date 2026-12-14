import test from 'node:test'
import assert from 'node:assert/strict'
import {referenceBlocks} from '../../shared/site/reference-markdown.ts'
import {readFileSync} from 'node:fs'
test('reference Markdown renders bounded headings, tables and lists without executable HTML',()=>{
 const b=referenceBlocks('## Example\n\nA paragraph.\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n- First\n- Second\n\n<script>alert(1)</script>')
 assert.deepEqual(b.map(x=>x.kind),['heading','paragraph','table','list','paragraph'])
 assert.equal(b[2].rows[0][1],'2')
 assert.match(b[4].text,/<script>/)
 const view=readFileSync(new URL('../../app/components/ReferenceBody.vue',import.meta.url),'utf8')
 assert.doesNotMatch(view,/v-html|<component\b/)
})
test('genuine webinar registration is session and origin protected',()=>{
 const api=readFileSync(new URL('../../server/api/v1/review-webinar-registration.post.ts',import.meta.url),'utf8')
 assert.match(api,/!hasAccount\(event\)/);assert.match(api,/getHeader\(event,'origin'\)/);assert.match(api,/event.context.skillorSubject/);assert.match(api,/pgReferenceRepository.registered/)
})
