import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import fixture from '../../content/development/d005-content.json' with { type: 'json' }
import { createRecord, statusChange, validate } from '../../engineering/d005/publish.mjs'

const allRecords = pkg => [
  ...pkg.articles, ...pkg.careers, ...pkg.projects, ...pkg.webinars, ...pkg.resources,
  ...pkg.courses.flatMap(course => [course, ...course.modules.flatMap(module => module.lessons)]),
]

test('every published content type rejects blank summaries and bodies independently', () => {
  const samples = new Map(allRecords(fixture).map(record => [record.type, record.publicId]))
  for (const [type, id] of samples) {
    for (const field of ['summary', 'markdown']) {
      for (const value of ['', ' \n\t ']) {
        const copy = structuredClone(fixture)
        allRecords(copy).find(record => record.publicId === id)[field] = value
        assert.throws(() => validate(copy), new RegExp('Published ' + type + ' requires a nonblank summary and body'))
      }
    }
  }
})

test('draft records can be incomplete; a complete draft can be published', () => {
  const copy = structuredClone(fixture)
  const article = createRecord(copy, 'articles', 'A useful concept', 'a-useful-concept')
  assert.equal(validate(copy), copy)
  statusChange(copy, article.publicId, 'published')
  assert.throws(() => validate(copy), /nonblank summary and body/)
  article.summary = 'A concise explanation.'
  assert.throws(() => validate(copy), /nonblank summary and body/)
  article.markdown = 'An example with a practical explanation.'
  assert.equal(validate(copy), copy)
  statusChange(copy, article.publicId, 'archived')
  article.markdown = ''
  assert.equal(validate(copy), copy)
})

test('webinar validation accepts real dates, leap years and explicit valid offsets', () => {
  for (const [start, end] of [
    ['2028-02-29T10:00:00Z', '2028-02-29T11:00:00Z'],
    ['2027-12-31T23:59:59+05:30', '2028-01-01T00:30:00+05:30'],
    ['2027-01-01T00:00:00-14:00', '2027-01-01T01:00:00-14:00'],
    ['2027-01-01T00:00:00.123Z', '2027-01-01T01:00:00.123Z'],
  ]) {
    const copy = structuredClone(fixture)
    Object.assign(copy.webinars[0], { startsAt: start, endsAt: end })
    assert.equal(validate(copy), copy)
  }
})

test('webinar validation rejects normalized impossible days, invalid clock values and UTC offsets', () => {
  const invalid = [
    '2027-02-29T10:00:00Z', '2028-02-30T10:00:00Z', '2027-04-31T10:00:00Z',
    '2027-01-00T10:00:00Z', '0000-01-01T10:00:00Z', '2027-13-01T10:00:00Z',
    '2027-01-01T24:00:00Z', '2027-01-01T10:60:00Z', '2027-01-01T10:00:60Z',
    '2027-01-01T10:00:00+14:30', '2027-01-01T10:00:00-15:00',
    '2027-01-01T10:00:00+05:60', '2027-01-01T10:00:00',
  ]
  for (const timestamp of invalid) {
    const copy = structuredClone(fixture)
    Object.assign(copy.webinars[0], { startsAt: timestamp, endsAt: '2029-01-01T00:00:00Z' })
    assert.throws(() => validate(copy), /Invalid webinar times/, timestamp)
    const reversed = structuredClone(fixture)
    Object.assign(reversed.webinars[0], { startsAt: '2026-01-01T00:00:00Z', endsAt: timestamp })
    assert.throws(() => validate(reversed), /Invalid webinar times/, timestamp)
  }
})

test('CLI refuses publishing an empty draft without modifying its package file', () => {
  const directory = mkdtempSync(join(tmpdir(), 'skillor-publishing-'))
  const filename = join(directory, 'package.json')
  const publisher = fileURLToPath(new URL('../../engineering/d005/publish.mjs', import.meta.url))
  const copy = structuredClone(fixture)
  const article = createRecord(copy, 'articles', 'A useful concept', 'a-useful-concept')
  const before = JSON.stringify(copy)
  try {
    writeFileSync(filename, before)
    const result = spawnSync(process.execPath, [publisher, 'publish', filename, article.publicId], { encoding: 'utf8' })
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /nonblank summary and body/)
    assert.equal(readFileSync(filename, 'utf8'), before)
    article.summary = 'A summary.'
    article.markdown = 'An explanation.'
    writeFileSync(filename, JSON.stringify(copy))
    const completed = spawnSync(process.execPath, [publisher, 'publish', filename, article.publicId], { encoding: 'utf8' })
    assert.equal(completed.status, 0, completed.stderr)
    assert.equal(JSON.parse(readFileSync(filename, 'utf8')).articles.find(record => record.publicId === article.publicId).publication, 'published')
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
