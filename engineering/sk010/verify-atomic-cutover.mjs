import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { executeMigration, migrationSql } from './migrate.mjs'

// This failure-injection suite must never connect to a real development or
// production database. It is limited to the dedicated disposable CI service.
assert.equal(process.env.GITHUB_ACTIONS, 'true')
assert.equal(process.env.PGHOST, 'localhost')
assert.equal(process.env.PGDATABASE, 'skillor_test')
assert.equal(process.env.PGUSER, 'postgres')
const pg = {
  PGHOST: 'localhost', PGPORT: '5432', PGDATABASE: 'skillor_test',
  PGUSER: 'postgres', PGPASSWORD: process.env.PGPASSWORD, PGSSLMODE: 'disable',
}
function query(sql) {
  const result = spawnSync('psql', ['-X','-At','-v','ON_ERROR_STOP=1','-c',sql], {
    env: { PATH: process.env.PATH, HOME: process.env.HOME, ...pg },
    encoding: 'utf8', timeout: 10000,
  })
  assert.equal(result.status, 0, result.stderr)
  return result.stdout.trim()
}
const blank = "SELECT to_regclass('public.skillor_discovery') IS NULL AND to_regclass('public.skillor_schema_revision') IS NULL AND to_regclass('public.skillor_account') IS NULL"
assert.equal(query(blank), 't')
query('CREATE TABLE public.skillor_schema_revision (revision text PRIMARY KEY)')
query("INSERT INTO public.skillor_schema_revision VALUES ('sk010-v1')")
const partial = executeMigration(pg)
assert.notEqual(partial.status, 0)
assert.match(partial.stderr, /Partial SK-010 cutover/)
query('DROP TABLE public.skillor_schema_revision')
assert.equal(query(blank), 't')
const sourceCount = query('SELECT count(*) FROM skillor_d005_review.article')
const failed = executeMigration(pg, migrationSql() + "DO $$ BEGIN RAISE EXCEPTION 'SK010 deliberate rollback'; END $$;\n")
assert.notEqual(failed.status, 0)
assert.match(failed.stderr, /SK010 deliberate rollback/)
assert.equal(query(blank), 't', 'all reconstructed objects must roll back')
assert.equal(query('SELECT count(*) FROM skillor_d005_review.article'), sourceCount)
for (let i = 0; i < 2; i++) {
  const result = executeMigration(pg)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(query("SELECT count(*) FROM public.skillor_schema_revision WHERE revision IN ('sk010-v1','sk010-d004-history-v1','sk010-integrity-v1','sk010-accounts-v1')"), '4')
}
const disabled = executeMigration(pg, 'ALTER TABLE public.skillor_body DISABLE TRIGGER skillor_complete_body;\n' + migrationSql())
assert.notEqual(disabled.status, 0)
assert.match(disabled.stderr, /integrity enforcement missing or disabled/)
assert.equal(query("SELECT tgenabled FROM pg_trigger WHERE tgrelid='public.skillor_body'::regclass AND tgname='skillor_complete_body'"), 'O')
// A stale writer must fail even without taking the advisory lock.
for (const statement of [
  'UPDATE skillor_d005_review.article SET title=title',
  'DELETE FROM skillor_d005_review.article WHERE false',
  'UPDATE public."User" SET name=name',
]) {
  const rejected = spawnSync('psql', ['-X','-v','ON_ERROR_STOP=1','-c',statement], {
    env: { PATH: process.env.PATH, HOME: process.env.HOME, ...pg },
    encoding: 'utf8', timeout: 10000,
  })
  assert.notEqual(rejected.status, 0)
  assert.match(rejected.stderr, /Legacy development storage is retired/)
}
assert.equal(query('SELECT count(*) FROM skillor_d005_review.article'), sourceCount)
console.log('Atomic rollback, partial-cutover refusal, source preservation, integrity validation and replay passed')
