import test from 'node:test'
import assert from 'node:assert/strict'
import {articleReadingMinutes} from '../../shared/site/article-reading.ts'
import {detailPayload,flatten,metadata} from '../../shared/site/d005-content.ts'
import pkg from '../../content/development/d005-content.json' with {type:'json'}

test('Unicode, empty Markdown and bounded reading rates',()=>{
 assert.equal(articleReadingMinutes(''),1)
 assert.equal(articleReadingMinutes('भारत में वित्त शिक्षा',2),2)
 assert.equal(articleReadingMinutes('One two three four five',2),3)
 assert.equal(articleReadingMinutes('One two',0),1)
})
test('code and link targets do not inflate reading time',()=>{
 assert.equal(articleReadingMinutes('[Read here](https://example.com/long/path) one',2),2)
 assert.equal(articleReadingMinutes('One two\n\n\`\`\`js\nconst example = 42\n\`\`\`',2),1)
})
test('D007 reading time is projected only for articles with body text',()=>{
 const rows=flatten(pkg)
 const safe=metadata(rows)
 const article=rows.find(r=>r.type==='article'&&r.markdown?.trim())
 assert.ok(article)
 assert.equal(detailPayload(safe,article,false).readingMinutes,articleReadingMinutes(article.markdown))
 const other=rows.find(r=>r.type==='career')
 assert.ok(other)
 assert.equal(detailPayload(safe,other,false).readingMinutes,null)
 assert.equal(detailPayload(safe,{...article,markdown:''},false).readingMinutes,null)
})

test('D007 reading estimate excludes tilde fences and handles empty drafts',()=>{
 assert.equal(articleReadingMinutes('~~~js\n'+Array(300).fill('hidden').join(' ')+'\n~~~\nVisible words'),1)
 assert.equal(articleReadingMinutes('~~~js\n'+Array(300).fill('hidden').join(' ')+'\n~~~'),1)
 assert.equal(articleReadingMinutes(''),1)
})
