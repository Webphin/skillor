import test from 'node:test'
import assert from 'node:assert/strict'
import data from '../../content/development/d005-content.json' with {type:'json'}
import { edition, permittedLink, duration } from '../../shared/site/editorial.ts'
import { inlineTokens, referenceBlocks } from '../../shared/site/reference-markdown.ts'
import { normalizeSearch } from '../../shared/site/discovery.ts'
import { flatten, metadata, scopedSearch, detailPayload } from '../../shared/site/d005-content.ts'
import { validate } from '../../engineering/d005/publish.mjs'

test('Source identifiers follow first use and allow printed works', () => {
  const article = edition('Text [^book] [^web] [^book]\n[^web]: Online | https://example.org/\n[^book]: Printed edition, p. 5\n[^more]: Appendix')
  assert.deepEqual(article.references.map(s => s.key), ['book','web'])
  assert.equal(article.further[0].key, 'more')
  assert.equal(inlineTokens(article.text).filter(t => t.kind === 'citation').length, 3)
  assert.deepEqual(article.problems, [])
})
test('Unsafe links, missing sources and broken publications are refused', () => {
  for (const link of ['//host','javascript:void','https://name:pass@example.org','/\\host']) assert.equal(permittedLink(link), false)
  for (const markdown of ['[^lost]', '![ ](/a.png)', '[unsafe](http://example.org)', '~~~js\n1', ' ']) {
    const copy = structuredClone(data)
    copy.articles[0].markdown = markdown
    assert.throws(() => validate(copy))
    copy.articles[0].publication = 'draft'
    validate(copy)
  }
})
test('Heading links are unique, independent of prose, and omit fenced examples', () => {
  const input = '## First\n### First\n~~~md\n## Hidden\n~~~\n## First-2'
  const ids = text => referenceBlocks(text).filter(b => b.kind === 'heading').map(b => b.id)
  assert.deepEqual(ids(input), ids('Intro\n'+input))
  assert.equal(new Set(ids(input)).size, 3)
  assert.equal(referenceBlocks(input)[1].nested, true)
  assert.equal(referenceBlocks('![Chart](/chart.png) *Sales*')[0].caption, 'Sales')
})
test('Directory uses actual dates with bounded metadata and independent sorting', () => {
  const rows = flatten(data).filter(row => row.type === 'article')
  rows[1].publishedAt = '2026-03-20'
  rows[0].publishedAt = '2026-01-01'
  const search = order => scopedSearch(metadata(rows), normalizeSearch({order},'articles'))
  assert.equal(search().items[0].title, rows[1].title)
  assert.equal(search('oldest').items[0].title, rows[0].title)
  assert.deepEqual(search('az').items.map(i=>i.title),rows.map(r=>r.title).sort())
  assert.equal(search().directoryDetails[search().items[0].url].minutes,duration(rows[1].markdown))
  assert.ok(!JSON.stringify(search()).includes('markdown'))
})
test('Related article metadata permits protected entries without disclosing their body', () => {
  const rows = flatten(data).filter(row => row.type === 'article')
  rows[1].classification = rows[0].classification
  rows[1].access = 'authenticated'
  const guest = detailPayload(metadata(rows), rows[0], false)
  assert.equal(guest.related.length,1)
  assert.ok(!JSON.stringify(guest.related).includes('markdown'))
  assert.equal(guest.suggestions[guest.related[0].url].minutes,undefined)
  assert.equal(detailPayload(metadata(rows), rows[0], true).related.length,1)
  rows[1].publication = 'archived'
  assert.equal(detailPayload(metadata(rows), rows[0], true).related.length,0)
})

test('Reviewed visuals keep accessible data, reject invalid inputs and never execute scripts', () => {
  const spec = {renderer:'bars-v1',title:'Example',unit:'Orders',description:'Order counts by day',credit:'Illustrative data',rows:[['Mon',15],['Tue',30]]}
  const encode = value => '~~~visual\n'+JSON.stringify(value)+'\n~~~'
  assert.deepEqual(referenceBlocks(encode(spec))[0],{kind:'visual',spec})
  for (const patch of [{credit:''},{rows:[['Mon',-1]]},{renderer:'script'},{rows:[['A',1],['A',2]]}]) {
    const draft = structuredClone(data)
    draft.articles[0].markdown = encode({...spec,...patch})
    assert.throws(()=>validate(draft),/Invalid visual/)
  }
})

test('Optional article descriptors stay out of the subject dropdown and validate their parent', () => {
  const copy = structuredClone(data)
  copy.articles[0].classification = ['Finance','child:Finance/Receivables','tag:Liquidity','format:Case study']
  validate(copy)
  const result = scopedSearch(metadata(flatten(copy)),normalizeSearch({q:'liquidity'},'articles'))
  assert.equal(result.total,1)
  assert.deepEqual(result.categories,['Finance','Marketing','Operations'])
  copy.articles[0].classification.shift()
  assert.throws(()=>validate(copy),/category/)
})
