import assert from 'node:assert/strict'
import { PrismaClient } from '@prisma/client'
import { syncDevelopmentAccount } from '../../server/services/development-account.ts'

if (process.env.PGHOST !== 'localhost' || process.env.PGDATABASE !== 'skillor_test' ||
    new URL(process.env.DATABASE_URL ?? '').hostname !== 'localhost' ||
    new URL(process.env.DIRECT_URL ?? '').hostname !== 'localhost') {
  throw new Error('Account integration test is restricted to disposable PostgreSQL')
}
const db = new PrismaClient()
try {
  const original = await db.user.findUnique({ where: { auth0Id: 'auth0|migration-fixture' } })
  assert.ok(original)
  const copied = await db.skillorAccount.findUnique({ where: { authSubject: original.auth0Id } })
  assert.equal(copied.id, original.id)
  assert.equal(copied.email, original.email)
  assert.equal(copied.displayName, original.name)
  assert.equal(copied.createdAt.toISOString(), original.createdAt.toISOString())
  const updated = await syncDevelopmentAccount(db, { sub: original.auth0Id, name: 'Updated fixture' })
  assert.equal(updated.id, original.id)
  assert.equal(updated.displayName, 'Updated fixture')
  assert.equal((await db.user.findUnique({ where: { id: original.id } })).name, original.name)
  const fresh = await syncDevelopmentAccount(db, { sub: 'auth0|new-fixture', name: 'New fixture' })
  assert.ok(fresh.id)
  assert.equal((await syncDevelopmentAccount(db, { sub: fresh.authSubject })).id, fresh.id)
  assert.equal(await db.skillorAccount.count(), 2)
  console.log('Account reconstruction preserves identities and isolates development writes')
} finally { await db.$disconnect() }
