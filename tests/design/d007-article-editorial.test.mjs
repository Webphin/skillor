import test from 'node:test'
import assert from 'node:assert/strict'
import {validateArticleEditorialMarkdown} from '../../shared/site/article-editorial.ts'
import {validate} from '../../engineering/d005/publish.mjs'
import pkg from '../../content/development/d005-content.json' with {type:'json'}

test('D007 authoring checks allow HTTPS, local links and fenced examples',()=>{
 assert.deepEqual(validateArticleEditorialMarkdown('# Title\n[Source](https://example.org/paper) [Chapter](/articles/abc)\n\`\`\`ts\nconst a=1\n\`\`\`'),[])
})
test('D007 authoring rejects unsafe link schemes, protocol-relative links and unclosed fences',()=>{
 for(const link of ['[bad](javascript:alert)','[bad](data:text/html)','[bad](//evil.example/path)','[bad](http://insecure.example)']){
  assert.ok(validateArticleEditorialMarkdown(link).some(e=>e.includes('Unsafe')),link)
 }
 assert.ok(validateArticleEditorialMarkdown('\`\`\`ts\nconst a=1').some(e=>e.includes('Unclosed')))
})
test('D007 invalid published Markdown cannot pass package validation',()=>{
 const p=structuredClone(pkg)
 p.articles[0].markdown='[unsafe](javascript:alert)'
 assert.throws(()=>validate(p),/Unsafe or unsupported Markdown link/)
 p.articles[0].publication='draft'
 assert.equal(validate(p),p)
})
