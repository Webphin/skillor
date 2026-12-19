import test from 'node:test'
import assert from 'node:assert/strict'
import {inlineTokens} from '../../shared/site/reference-markdown.ts'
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

test('D007 article URLs remain unique even when public identities differ',()=>{
 const p=structuredClone(pkg)
 const clone=structuredClone(p.articles[0])
 clone.id='018f0000-0000-7000-8000-000000000001'
 clone.publicId='55555555-5555-4555-8555-555555555555'
 p.articles.push(clone)
 assert.throws(()=>validate(p),/Duplicate article slug/)
 clone.slug='distinct-article-url'
 assert.equal(validate(p),p)
})

test('D007 editorial validation rejects credentialed external links',()=>{
 assert.ok(validateArticleEditorialMarkdown('[Source](https://user:pass@example.org/study)').length>0)
 assert.deepEqual(validateArticleEditorialMarkdown('[Source](https://example.org/study)'),[])
})

test('D007 code examples are not validated as live links',()=>{
 assert.deepEqual(validateArticleEditorialMarkdown('## Demo\n~~~md\n[Example](javascript:example)\n~~~\nA paragraph'),[])
 assert.deepEqual(validateArticleEditorialMarkdown('## Demo\n\`\`\`md\n[Example](javascript:example)\n\`\`\`\nA paragraph'),[])
 assert.ok(validateArticleEditorialMarkdown('~~~md\nexample').includes('Unclosed fenced code block'))
})

test('D007 published articles require real classification and editorial summary',()=>{
 const p=structuredClone(pkg)
 p.articles[0].classification=[]
 assert.throws(()=>validate(p),/requires at least one category/)
 p.articles[0].classification=['Finance']
 p.articles[0].summary=''
 assert.throws(()=>validate(p),/requires an editorial summary/)
 p.articles[0].publication='draft'
 assert.equal(validate(p),p)
})

test('D007 editorial image requires descriptive alt text and safe source',()=>{
 assert.ok(validateArticleEditorialMarkdown('![](/images/chart.png)').some(x=>x.includes('alt text')))
 assert.deepEqual(validateArticleEditorialMarkdown('![Bar chart of revenue](/images/chart.png)'),[])
 assert.ok(validateArticleEditorialMarkdown('![chart](http://example.org/chart.png)').some(x=>x.includes('Unsafe')))
})

test('D007 reader blocks credentialed external Markdown hyperlinks',()=>{
 assert.equal(inlineTokens('[private](https://user:pass@example.org/path)')[0].kind,'text')
 assert.equal(inlineTokens('[safe](https://example.org/path)')[0].kind,'link')
})
