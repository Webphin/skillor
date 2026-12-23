import test from 'node:test'
import assert from 'node:assert/strict'
import { migrationTarget, migrationBody, migrationSql } from '../../engineering/sk010/migrate.mjs'

const allowed = {
  GITHUB_REPOSITORY: 'Webphin/skillor',
  GITHUB_REF: 'refs/heads/development',
  GITHUB_EVENT_NAME: 'push',
  SKILLOR_DEVELOPMENT_DIRECT_URL: 'postgresql://test:dummy@ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require',
}
test('accepts only the known direct development target with TLS', () => {
  const target = migrationTarget(allowed)
  assert.equal(target.PGDATABASE, 'neondb')
  assert.equal(target.PGSSLMODE, 'verify-full')
  assert.equal(target.PGHOST, 'ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech')
})
for (const [label, overrides] of Object.entries({
  main: { GITHUB_REF: 'refs/heads/main' },
  pullRequest: { GITHUB_EVENT_NAME: 'pull_request' },
  fork: { GITHUB_REPOSITORY: 'other/skillor' },
  missingSecret: { SKILLOR_DEVELOPMENT_DIRECT_URL: '' },
  differentHost: { SKILLOR_DEVELOPMENT_DIRECT_URL: allowed.SKILLOR_DEVELOPMENT_DIRECT_URL.replace('ep-weathered-night-bifo1gns','ep-unknown') },
  pooler: { SKILLOR_DEVELOPMENT_DIRECT_URL: allowed.SKILLOR_DEVELOPMENT_DIRECT_URL.replace('bifo1gns.','bifo1gns-pooler.') },
  noTLS: { SKILLOR_DEVELOPMENT_DIRECT_URL: allowed.SKILLOR_DEVELOPMENT_DIRECT_URL.replace('sslmode=require','sslmode=disable') },
  wrongDatabase: { SKILLOR_DEVELOPMENT_DIRECT_URL: allowed.SKILLOR_DEVELOPMENT_DIRECT_URL.replace('/neondb','/other') },
  injectedOptions: { SKILLOR_DEVELOPMENT_DIRECT_URL: allowed.SKILLOR_DEVELOPMENT_DIRECT_URL+'&options=invalid' },
})) {
  test('refuses '+label, () => assert.throws(() => migrationTarget({ ...allowed, ...overrides })))
}

test('preserves explicitly required channel binding', () => {
  assert.equal(migrationTarget({ ...allowed, SKILLOR_DEVELOPMENT_DIRECT_URL: allowed.SKILLOR_DEVELOPMENT_DIRECT_URL+'&channel_binding=require' }).PGCHANNELBINDING, 'require')
})
test('refuses conflicting TLS and weakened channel binding', () => {
  for (const options of ['&sslmode=disable', '&channel_binding=disable', '&channel_binding=require&channel_binding=require']) {
    assert.throws(() => migrationTarget({ ...allowed, SKILLOR_DEVELOPMENT_DIRECT_URL: allowed.SKILLOR_DEVELOPMENT_DIRECT_URL+options }))
  }
})

test('deployment strips only outer transaction boundaries and preserves procedural blocks', () => {
  assert.equal(migrationBody('BEGIN;\nDO $$ BEGIN\n  NULL;\nEND $$;\nCOMMIT;\n'), 'DO $$ BEGIN\n  NULL;\nEND $$;')
  for (const sql of ['SELECT 1;', 'BEGIN;\nCOMMIT;\nSELECT 1;\nCOMMIT;','BEGIN;\nROLLBACK;\nCOMMIT;']) {
    assert.throws(() => migrationBody(sql), /transaction boundary/)
  }
  const sql = migrationSql()
  assert.doesNotMatch(sql, /^(?:BEGIN|COMMIT|ROLLBACK);\s*$/m)
  assert.match(sql, /Partial SK-010 cutover/)
  assert.match(sql, /SK-010 integrity enforcement missing or disabled/)
  assert.match(sql, /SK-010 required relation missing/)
  for (const revision of ['sk010-v1','sk010-d004-history-v1','sk010-integrity-v1','sk010-accounts-v1']) {
    assert.ok(sql.includes("VALUES ('"+revision+"')"), revision)
  }
})
