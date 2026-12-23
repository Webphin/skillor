import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PrismaClient } from '@prisma/client'
import { validate } from '../d005/publish.mjs'
import { publishReconstructed } from './publish.mjs'
import { d005ContentGroups } from '../../shared/site/d005-limits.ts'

if (process.env.PGHOST !== 'localhost' || process.env.PGDATABASE !== 'skillor_test' ||
    new URL(process.env.DIRECT_URL ?? '').hostname !== 'localhost' ||
    new URL(process.env.DATABASE_URL ?? '').hostname !== 'localhost') {
  throw new Error('Publisher integration test is limited to disposable local PostgreSQL')
}
const db = new PrismaClient()
const packageData = validate(JSON.parse(await readFile(new URL('../../content/development/d005-content.json', import.meta.url), 'utf8')))
try {
  const before = await db.skillorContent.findMany({ select: { id: true, publicId: true, kind: true }, orderBy: { id: 'asc' } })
  await db.$transaction(tx => publishReconstructed(tx, packageData, d005ContentGroups), { timeout: 30000 })
  const after = await db.skillorContent.findMany({ select: { id: true, publicId: true, kind: true }, orderBy: { id: 'asc' } })
  assert.deepEqual(after, before)
  assert.equal(await db.skillorBody.count(), before.length)
  assert.equal(await db.skillorWebinar.count({ where: { verifiedAt: { not: null } } }), 0)
  const incomplete = structuredClone(packageData)
  incomplete.articles.pop()
  await assert.rejects(db.$transaction(tx => publishReconstructed(tx, incomplete, d005ContentGroups)), /identity omitted/)
  assert.equal(await db.skillorContent.count(), before.length)
  console.log('Reconstructed publisher preserves identities, denies omissions and keeps events unverified')
} finally { await db.$disconnect() }
