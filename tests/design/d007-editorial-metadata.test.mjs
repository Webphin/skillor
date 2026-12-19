import test from 'node:test'
import assert from 'node:assert/strict'
import {estimateReadingMinutes} from '../../shared/site/editorial-metadata.ts'

test('D007 reading time is deterministic and has a minimum of one minute', () => {
  assert.equal(estimateReadingMinutes(''), 1)
  assert.equal(estimateReadingMinutes('One two three four five', 2), 3)
  assert.equal(estimateReadingMinutes('One two three four', 2), 2)
})

test('D007 estimate counts link labels but not destinations or fenced code', () => {
  assert.equal(estimateReadingMinutes('[Read here](https://example.com/very/long/path) one', 2), 2)
  assert.equal(estimateReadingMinutes('One two\\n\\n\`\`\`js\\nconst secret = 42\\n\`\`\`', 2), 1)
})

test('D007 estimate handles Unicode text and invalid rates safely', () => {
  assert.equal(estimateReadingMinutes('भारत में वित्त शिक्षा', 2), 2)
  assert.equal(estimateReadingMinutes('one two', 0), 1)
})
