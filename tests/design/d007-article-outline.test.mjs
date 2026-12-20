import test from 'node:test'
import assert from 'node:assert/strict'
import {referenceBlocks} from '../../shared/site/reference-markdown.ts'
import {articleOutline} from '../../shared/site/article-outline.ts'
import {detailPayload,flatten} from '../../shared/site/d005-content.ts'
import pkg from '../../content/development/d005-content.json' with {type:'json'}

test('D007 article outline is deterministic and ignores code examples',()=>{
 const markdown='## Introduction\n### Why this matters\n## Introduction\n\`\`\`md\n## Hidden\n\`\`\`\n## Résumé'
 assert.deepEqual(articleOutline(markdown),[
  {level:2,title:'Introduction',anchor:'article-section-introduction'},
  {level:3,title:'Why this matters',anchor:'article-section-why-this-matters'},
  {level:2,title:'Introduction',anchor:'article-section-introduction-2'},
  {level:2,title:'Résumé',anchor:'article-section-resume'}
 ])
})
test('D007 outline only applies to articles, without exposing metadata bodies',()=>{
 const rows=flatten(pkg)
 const article=rows.find(r=>r.type==='article')
 const course=rows.find(r=>r.type==='course')
 assert.deepEqual(detailPayload(rows,article,false).articleOutline,articleOutline(article.markdown))
 assert.deepEqual(detailPayload(rows,course,false).articleOutline,[])
})

test('D007 shared educational renderer retains semantic H2 and H3 structure',()=>{
 const blocks=referenceBlocks('## Section\n\nText\n\n### Detail\n\nMore text')
 assert.deepEqual(blocks.filter(block=>block.kind==='heading').map(block=>({text:block.text,level:block.level})),[
  {text:'Section',level:2},{text:'Detail',level:3}
 ])
})

test('D007 editorial figures preserve alt text, safe URLs and captions',()=>{
 const valid=referenceBlocks('![A process diagram](/figures/process.svg) *Diagram by the editorial team*')
 assert.deepEqual(valid,[{kind:'image',alt:'A process diagram',src:'/figures/process.svg',caption:'Diagram by the editorial team'}])
 assert.deepEqual(referenceBlocks('![bad](javascript:alert(1))').filter(b=>b.kind==='image'),[])
 assert.deepEqual(referenceBlocks('![bad](//evil.example/pixel)').filter(b=>b.kind==='image'),[])
})

test('D007 tilde code fences remain code, not article headings or figures',()=>{
 const blocks=referenceBlocks('~~~md\n## Not a heading\n![not an image](/foo.png)\n~~~\n## Actual heading')
 assert.equal(blocks[0].kind,'code')
 assert.match(blocks[0].text,/Not a heading/)
 assert.equal(blocks.filter(b=>b.kind==='image').length,0)
 assert.equal(blocks.filter(b=>b.kind==='heading').length,1)
})

test('D007 image after a paragraph remains a separate responsive figure',()=>{
 const blocks=referenceBlocks('A useful explanation.\n![A labelled chart](/images/chart.svg)\nNext paragraph.')
 assert.deepEqual(blocks.map(b=>b.kind),['paragraph','image','paragraph'])
})

test('D007 rendering does not load credential-bearing remote figures',()=>{
 const blocks=referenceBlocks('![Private](https://user:pass@example.org/image.png)')
 assert.equal(blocks.some(b=>b.kind==='image'),false)
})

test('D007 public outline matches rendered IDs and avoids collisions with numbered titles',()=>{
 const markdown='## Example\n## Example\n## Example-2\n\nA paragraph.\n## Final section'
 const headings=referenceBlocks(markdown).filter(block=>block.kind==='heading')
 const outline=articleOutline(markdown)
 assert.deepEqual(outline.map(h=>h.anchor),headings.map(h=>h.id))
 assert.equal(new Set(outline.map(h=>h.anchor)).size,outline.length)
 assert.equal(articleOutline('A new paragraph.\n\n'+markdown)[0].anchor,outline[0].anchor)
})
