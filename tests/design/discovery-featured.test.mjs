import test from 'node:test'
import assert from 'node:assert/strict'
import { featuredRecords, scopedSearch } from '../../shared/site/d005-content.ts'
import { normalizeSearch, searchRecords, PAGE_SIZE } from '../../shared/site/discovery.ts'
import { createDiscoveryService } from '../../server/services/public-discovery.ts'

const identity = n => String(n).padStart(8, '0') + '-e29b-41d4-a716-446655440000'
function record(n, type = 'article', overrides = {}) {
  return {
    type, publicId: identity(n), slug: 'record-' + n, title: 'Record ' + n,
    summary: 'Discoverable summary', classification: ['Finance'],
    publication: 'published', visibility: 'development', access: 'open',
    publishedAt: '2026-12-01T12:00:00Z',
    ...overrides,
  }
}

test('D006 homepage selection remains representative beyond a mixed search page', () => {
  const articles = Array.from({ length: 50 }, (_, i) => record(i + 1, 'article', { title: 'A article ' + i }))
  const course = record(51, 'course', { title: 'Z Course' })
  const career = record(52, 'career')
  const project = record(53, 'project')
  const previous = record(54, 'webinar', { eventStatus: 'previous', publishedAt: '2026-12-10T00:00:00Z' })
  const upcoming = record(55, 'webinar', { eventStatus: 'upcoming', publishedAt: '2026-11-10T00:00:00Z' })
  const resource = record(56, 'resource', { markdown: 'PRIVATE_BODY', assetId: 'PRIVATE_ASSET', access: 'authenticated' })
  const rows = [...articles, course, career, project, previous, upcoming, resource,
    record(57, 'article', { publication: 'draft', publishedAt: '2027-01-01T00:00:00Z' }),
    record(58, 'webinar', { eventStatus: 'upcoming', cancelled: true, publishedAt: '2027-01-01T00:00:00Z' }),
    record(59, 'lesson', { coursePublicId: course.publicId, publishedAt: '2027-01-01T00:00:00Z' })]
  assert.ok(searchRecords(rows, normalizeSearch({}), true).items.every(item => item.type === 'article'))
  const featured = featuredRecords(rows)
  assert.deepEqual(featured.map(item => item.type), ['course', 'article', 'career', 'project', 'webinar', 'resource'])
  assert.ok(featured.find(item => item.type === 'webinar').url.includes(upcoming.publicId))
  assert.ok(featured.find(item => item.type === 'article').url.includes(articles[0].publicId))
  assert.equal(featured.length, 6)
  assert.doesNotMatch(JSON.stringify(featured), /PRIVATE_BODY|PRIVATE_ASSET/)
  assert.deepEqual(featuredRecords([previous, record(60, 'article', { publication: 'archived' })]).map(item => item.type), ['webinar'])
  assert.deepEqual(featuredRecords([]), [])
})

test('featured service distinguishes unavailable and empty and projects only six safe result types', async () => {
  assert.deepEqual(await createDiscoveryService(null).featured(), { status: 'unavailable' })
  const repository = {
    search: async request => searchRecords([], request),
    detail: async () => [],
    featured: async () => [],
  }
  assert.deepEqual(await createDiscoveryService(repository).featured(), { status: 'ready', items: [] })
  const source = { type: 'article', title: 'Published', summary: 'Safe', url: '/articles/example', internalBody: 'PRIVATE' }
  const service = createDiscoveryService({ ...repository, featured: async () => [source, source, { ...source, type: 'lesson' }] })
  assert.deepEqual(await service.featured(), { status: 'ready', items: [{ type: 'article', title: 'Published', summary: 'Safe', url: '/articles/example' }] })
})

test('search clamps stale pages, including empty results, and service reports the effective page', async () => {
  const rows = Array.from({ length: 45 }, (_, i) => record(i + 1, 'article', { visibility: 'reviewed' }))
  const search = request => searchRecords(rows, request)
  const page = search(normalizeSearch({ page: '100' }))
  assert.equal(page.page, 3)
  assert.equal(page.items.length, 45 - 2 * PAGE_SIZE)
  assert.deepEqual(search(normalizeSearch({ page: '100', q: 'no such result' })).page, 1)
  const service = createDiscoveryService({ search: async request => search(request), detail: async () => rows, featured: async () => [] })
  const response = await service.search({ page: '100' })
  assert.equal(response.page, 3)
  assert.equal(response.request.page, 3)
  assert.equal(response.items.length, 5)
})

test('lesson parent indexing excludes unpublished parents and orphan facets, counts visible lessons by course', () => {
  const course = record(1, 'course')
  const draft = record(3, 'course', { publication: 'draft' })
  const rows = [
    course, draft,
    record(2, 'lesson', { coursePublicId: course.publicId, modulePosition: 1 }),
    record(4, 'lesson', { coursePublicId: draft.publicId, classification: ['Orphan'] }),
    record(5, 'lesson', { coursePublicId: identity(99), classification: ['Missing'] }),
    record(6, 'lesson', { coursePublicId: course.publicId, modulePosition: 2 }),
    record(7, 'lesson', { coursePublicId: course.publicId, publication: 'draft', modulePosition: 3 }),
  ]
  const global = searchRecords(rows, normalizeSearch({ type: 'lesson' }), true)
  assert.equal(global.total, 2)
  assert.deepEqual(global.categories, ['Finance'])
  const scoped = scopedSearch(rows, normalizeSearch({}, 'courses'))
  assert.equal(scoped.total, 1)
  const details = scoped.directoryDetails[scoped.items[0].url]
  assert.equal(details.lessons, 2)
  assert.equal(details.modules, 2)
})
