import test from 'node:test'
import assert from 'node:assert/strict'
import {renderArticlePreview} from '../../engineering/d005/article-preview.mjs'

const record={type:'article',publication:'draft',title:'<unsafe> & title',summary:'A "summary"',classification:['Finance'],markdown:'## Introduction\n\nHello **reader**.\n\n![Example chart](/images/chart.png) *Example caption*\n\n| Topic | Value |\n| --- | --- |\n| A | B |'}

test('D007 editorial preview escapes markup, renders blocks and never embeds executable scripts',()=>{
 const html=renderArticlePreview(record)
 assert.match(html,/&lt;unsafe&gt; &amp; title/)
 assert.doesNotMatch(html,/<unsafe>/)
 assert.match(html,/<strong>reader<\/strong>/)
 assert.match(html,/alt="Example chart"/)
 assert.match(html,/<figcaption>Example caption<\/figcaption>/)
 assert.match(html,/<table>/)
 assert.match(html,/Content-Security-Policy/)
 assert.match(html,/default-src &#39;none&#39;/)
 assert.doesNotMatch(html,/<script/)
})
test('D007 preview rejects non-article records',()=>{
 assert.throws(()=>renderArticlePreview({...record,type:'course'}),/requires an article/)
})
test('D007 draft preview displays authoring validation warnings',()=>{
 const html=renderArticlePreview({...record,markdown:'![ ](javascript:alert)'})
 assert.match(html,/Editorial issues/)
 assert.match(html,/Unsafe or unsupported Markdown link/)
})
