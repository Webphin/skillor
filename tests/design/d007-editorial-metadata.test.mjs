import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {estimateReadingMinutes} from '../../shared/site/editorial-metadata.ts'

test('D007 reading time is deterministic and has a minimum of one minute', () => {
  assert.equal(estimateReadingMinutes(''), 1)
  assert.equal(estimateReadingMinutes('One two three four five', 2), 3)
  assert.equal(estimateReadingMinutes('One two three four', 2), 2)
})

test('D007 estimate counts link labels but not destinations or fenced code', () => {
  assert.equal(estimateReadingMinutes('[Read here](https://example.com/very/long/path) one', 2), 2)
  assert.equal(estimateReadingMinutes('One two\n\n```js\nconst secret = 42\n```', 2), 1)
})

test('D007 estimate handles Unicode text and invalid rates safely', () => {
  assert.equal(estimateReadingMinutes('भारत में वित्त शिक्षा', 2), 2)
  assert.equal(estimateReadingMinutes('one two', 0), 1)
})

test('D007 detail metadata is calculated and displayed only for actual article Markdown', () => {
  const payload = readFileSync(new URL('../../shared/site/d005-content.ts', import.meta.url), 'utf8')
  const component = readFileSync(new URL('../../app/components/ContentDetail.vue', import.meta.url), 'utf8')
  const contract = readFileSync(new URL('../../types/discovery.ts', import.meta.url), 'utf8')
  assert.match(payload, /record\.type==='article'&&record\.markdown\?\.trim\(\)\?estimateReadingMinutes\(record\.markdown\):null/)
  assert.match(component, /section==='articles'.*resolved\.readingMinutes/)
  assert.match(contract, /readingMinutes: number \| null/)
})
