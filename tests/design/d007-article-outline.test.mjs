import test from 'node:test'
import assert from 'node:assert/strict'
import {articleOutline} from '../../shared/site/article-outline.ts'
import {detailPayload,flatten} from '../../shared/site/d005-content.ts'
import pkg from '../../content/development/d005-content.json' with {type:'json'}

test('D007 article outline is deterministic and ignores code examples',()=>{
 const markdown='## Introduction\n### Why this matters\n## Introduction\n\`\`\`md\n## Hidden\n\`\`\`\n## Résumé'
 assert.deepEqual(articleOutline(markdown),[
  {level:2,title:'Introduction',anchor:'introduction'},
  {level:3,title:'Why this matters',anchor:'why-this-matters'},
  {level:2,title:'Introduction',anchor:'introduction-2'},
  {level:2,title:'Résumé',anchor:'resume'}
 ])
})
test('D007 outline only applies to articles, without exposing metadata bodies',()=>{
 const rows=flatten(pkg)
 const article=rows.find(r=>r.type==='article')
 const course=rows.find(r=>r.type==='course')
 assert.deepEqual(detailPayload(rows,article,false).articleOutline,articleOutline(article.markdown))
 assert.deepEqual(detailPayload(rows,course,false).articleOutline,[])
})
