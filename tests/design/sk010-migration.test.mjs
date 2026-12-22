import test from 'node:test'
import assert from 'node:assert/strict'
import { migrationTarget } from '../../engineering/sk010/migrate.mjs'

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
