// Replay the original four-stage migration after SK-010 naming cutover.
// This must remain a no-op with intact renamed relations and integrity triggers.
import assert from 'node:assert/strict'
import { executeMigration, migrationSql } from './migrate.mjs'

const local = process.env.PGHOST === 'localhost' &&
  process.env.PGDATABASE === 'skillor_test' &&
  new URL(process.env.DATABASE_URL ?? '').hostname === 'localhost' &&
  new URL(process.env.DIRECT_URL ?? '').hostname === 'localhost'
if (!local) throw new Error('Post-naming replay requires disposable local PostgreSQL')
const pg = {
  PGHOST: 'localhost', PGPORT: process.env.PGPORT ?? '5432',
  PGDATABASE: 'skillor_test', PGUSER: process.env.PGUSER ?? 'postgres',
  PGPASSWORD: process.env.PGPASSWORD ?? '',
}
const result = executeMigration(pg, migrationSql())
assert.equal(result.error, undefined, 'Migration replay failed to start')
assert.equal(result.status, 0, 'Post-naming migration replay failed: ' +
  (result.stderr || '').slice(-1400))
console.log('Post-naming automatic migration replay passed')
