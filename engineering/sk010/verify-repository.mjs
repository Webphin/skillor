import assert from 'node:assert/strict'
import { PrismaClient } from '@prisma/client'
import { createSk010Postgres } from '../../server/services/sk010-postgres.ts'
import { normalizeSearch } from '../../shared/site/discovery.ts'

if (process.env.PGHOST !== 'localhost' || process.env.PGDATABASE !== 'skillor_test' ||
    new URL(process.env.DATABASE_URL ?? '').hostname !== 'localhost' ||
    new URL(process.env.DIRECT_URL ?? '').hostname !== 'localhost') {
  throw new Error('Repository integration test is restricted to disposable local PostgreSQL')
}
const db = new PrismaClient()
let allowed = true
const repository = createSk010Postgres(db, () => {
  if (!allowed) throw new Error('Development target not verified')
})
try {
  const metadata = await repository.detail()
  assert.ok(metadata.some(row => row.type === 'course'))
  assert.ok(!metadata.some(row => row.type === 'webinar'))
  assert.ok(metadata.every(row => !('markdown' in row) && !('practice' in row) && !('assetId' in row)))
  const lesson = metadata.find(row => row.type === 'lesson' && row.access === 'authenticated')
  assert.ok(lesson)
  const course = metadata.find(row => row.publicId === lesson.coursePublicId)
  assert.ok(course)
  const request = { section: 'courses', publicId: lesson.publicId, slug: lesson.slug,
    coursePublicId: course.publicId, courseSlug: course.slug }
  const guest = await repository.select(request, false)
  assert.equal(guest.result.status, 'sign-in')
  assert.equal(guest.record, null)
  const signedIn = await repository.select(request, true)
  assert.equal(signedIn.result.status, 'found')
  assert.ok(signedIn.record.markdown.length > 0)
  const search = await repository.search(normalizeSearch({}, 'resources'))
  assert.ok(search.total > 0)
  const featured = await repository.featured()
  assert.deepEqual(new Set(featured.map(item => item.type)), new Set(['article','course','career','project','resource']))
  const assetRecord = await db.skillorBody.findFirst({ where: { assetId: { not: null }, kind: 'resource' }, include: { content: true } })
  assert.ok(assetRecord)
  const asset = await repository.downloadable(assetRecord.content.publicId)
  assert.equal(asset.mime, 'text/csv')
  const webinar = await db.skillorContent.findFirst({ where: { kind: 'webinar' } })
  assert.ok(webinar)
  assert.equal(await db.$transaction(tx => repository.register(webinar.publicId, 'auth0|test-no-fake-event', tx)), 0)
  assert.equal(await repository.registered(webinar.publicId, 'auth0|test-no-fake-event'), false)
  allowed = false
  await assert.rejects(repository.detail(), /target not verified/)
  console.log('Reconstructed repository: catalogue, protected detail, asset, featured, registration and guard passed')
} finally { await db.$disconnect() }
