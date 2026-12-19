import test from 'node:test'
import assert from 'node:assert/strict'
import {articleReferences} from '../../shared/site/article-references.ts'
import {detailPayload,flatten} from '../../shared/site/d005-content.ts'
import pkg from '../../content/development/d005-content.json' with {type:'json'}

test('D007 citations deduplicate links and ignore images, local links and code',()=>{
 const markdown='[Source A](https://example.org/study) [Again](https://example.org/study)\n![Photo](https://example.org/image)\n[Internal](/articles/intro)\n\`\`\`md\n[Hidden](https://example.org/hidden)\n\`\`\`\n[Source B](https://example.org/data)'
 assert.deepEqual(articleReferences(markdown),[
  {label:'Source A',url:'https://example.org/study'},
  {label:'Source B',url:'https://example.org/data'}
 ])
})
test('D007 citation metadata remains article-specific',()=>{
 const rows=flatten(pkg)
 const article=rows.find(r=>r.type==='article')
 const course=rows.find(r=>r.type==='course')
 assert.deepEqual(detailPayload(rows,article,false).articleReferences,articleReferences(article.markdown))
 assert.deepEqual(detailPayload(rows,course,false).articleReferences,[])
})
