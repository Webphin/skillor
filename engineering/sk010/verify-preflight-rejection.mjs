// SK-010: prove the read-only preflight refuses a repeated naming cutover.
// Disposable PostgreSQL only; never run this script against Neon.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const env = process.env
assert.equal(env.PGHOST, 'localhost', 'Disposable PostgreSQL host required')
assert.equal(env.PGDATABASE, 'skillor_test', 'Disposable PostgreSQL database required')
for (const key of ['DATABASE_URL', 'DIRECT_URL']) {
  const url = new URL(env[key] ?? '')
  assert.equal(url.hostname, 'localhost', key + ' must be disposable local PostgreSQL')
  assert.equal(url.pathname, '/skillor_test', key + ' database must be disposable')
}
const pg = {
  PATH: env.PATH, HOME: env.HOME,
  PGHOST: 'localhost', PGPORT: env.PGPORT ?? '5432',
  PGDATABASE: 'skillor_test', PGUSER: env.PGUSER ?? 'postgres',
  PGPASSWORD: env.PGPASSWORD ?? '',
}
const execute = (sql) => spawnSync('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '--file=-'], {
  env: pg, input: sql, encoding: 'utf8', timeout: 30000,
})
const preflight = readFileSync(new URL('./preflight-naming.sql', import.meta.url), 'utf8')
const rejected = execute(preflight)
assert.equal(rejected.error, undefined, 'Preflight did not start')
assert.notEqual(rejected.status, 0, 'Already-renamed database unexpectedly passed preflight')
assert.match(rejected.stderr, /naming already applied/, 'Wrong preflight rejection reason')
const intact = execute(`
SELECT CASE WHEN
  (SELECT count(*) FROM public.skillor_schema_revision WHERE revision='sk010-naming-v1')=1
  AND to_regclass('public.accounts') IS NOT NULL
  AND to_regclass('public.content') IS NOT NULL
  AND to_regclass('public.skillor_account') IS NULL
  AND to_regclass('public.skillor_content') IS NULL
THEN 'PREFLIGHT_REJECTION_INTACT' ELSE 'INVALID' END;
`)
assert.equal(intact.status, 0, 'Unable to verify migrated state')
assert.match(intact.stdout, /PREFLIGHT_REJECTION_INTACT/, 'Preflight rejection damaged migrated state')
console.log('Read-only preflight rejected repeated naming; migrated state intact')
