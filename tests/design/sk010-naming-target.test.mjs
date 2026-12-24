import test from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { namingTarget } from '../../engineering/sk010/apply-naming.mjs'

const valid = {
  GITHUB_REPOSITORY: 'Webphin/skillor',
  GITHUB_REF: 'refs/heads/development',
  GITHUB_EVENT_NAME: 'workflow_dispatch',
  SKILLOR_NAMING_APPROVAL: 'APPLY-SK010-NAMING-DEVELOPMENT',
  SKILLOR_DEVELOPMENT_DIRECT_URL:
    'postgresql://dev-user:dummy-secret@ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=verify-full',
}

test('naming cutover requires explicit development workflow approval', () => {
  const pg = namingTarget(valid)
  assert.equal(pg.PGHOST, 'ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech')
  assert.equal(pg.PGSSLMODE, 'verify-full')
  for (const [key, value] of [
    ['GITHUB_REF', 'refs/heads/main'],
    ['GITHUB_EVENT_NAME', 'push'],
    ['GITHUB_REPOSITORY', 'Other/skillor'],
    ['SKILLOR_NAMING_APPROVAL', 'yes'],
    ['SKILLOR_DEVELOPMENT_DIRECT_URL', 'postgresql://user:pass@production.example.com/neondb?sslmode=require'],
    ['SKILLOR_DEVELOPMENT_DIRECT_URL', 'postgresql://user:pass@ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech/production?sslmode=require'],
    ['SKILLOR_DEVELOPMENT_DIRECT_URL', 'postgresql://user:pass@ep-weathered-night-bifo1gns.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=disable'],
  ]) {
    assert.throws(() => namingTarget({ ...valid, [key]: value }), key)
  }
})

test('approved runner requires postflight acceptance before success', () => {
  const source = readFileSync(new URL('../../engineering/sk010/apply-naming.mjs', import.meta.url), 'utf8')
  assert.match(source, /verify-naming\.sql/)
  assert.match(source, /acceptance\.status !== 0/)
  assert.match(source, /do not resume writes/)
})

test('read-only preflight runs before naming and fails closed', () => {
  const source=readFileSync(new URL('../../engineering/sk010/apply-naming.mjs',import.meta.url),'utf8')
  const preflight=readFileSync(new URL('../../engineering/sk010/preflight-naming.sql',import.meta.url),'utf8')
  assert.ok(source.indexOf('preflight-naming.sql')<source.indexOf('naming-development.sql'))
  assert.match(source,/preflight\.status !== 0/)
  assert.match(preflight,/BEGIN READ ONLY;/)
  assert.match(preflight,/COMMIT;/)
  assert.match(preflight,/article identity parity failed/)
  assert.match(preflight,/integrity function missing/)
  assert.doesNotMatch(preflight,/\b(?:ALTER|CREATE|DROP|INSERT|UPDATE|DELETE|TRUNCATE)\s+(?:TABLE|INTO|FROM|SCHEMA|FUNCTION|VIEW|public\.)/i)
})

test('error recovery CTA performs a clean home navigation',()=>{
  const cta=readFileSync(new URL('../../app/components/AppClosingCta.vue',import.meta.url),'utf8')
  assert.match(cta,/<a v-if="error" href="\/" class="sk-button sk-button--prominent closing-cta-button">/)
  assert.doesNotMatch(cta,/@click="clearError/)
  assert.match(cta,/label: 'Return home'/)
  const browser=readFileSync(new URL('../../engineering/verify-d002-browser.mjs',import.meta.url),'utf8')
  assert.match(browser,/await assertClosingCta\('\/'\)/)
  assert.doesNotMatch(browser,/await assertClosingCta\(null\)/)
})

test('runtime selects the renamed adapter only after the atomic naming revision',()=>{
  const source=readFileSync(new URL('../../server/services/d005-postgres.ts',import.meta.url),'utf8')
  const migration=readFileSync(new URL('../../engineering/sk010/naming-development.sql',import.meta.url),'utf8')
  assert.match(source,/WHERE revision = 'sk010-naming-v1'/)
  assert.doesNotMatch(source,/to_regclass\('public\.skillor_discovery'\) IS NOT NULL AS ready/)
  assert.match(source,/return reconstructionReady \? sk010Postgres : legacyPostgres/)
  assert.match(migration,/INSERT INTO public\.skillor_schema_revision \(revision\) VALUES \('sk010-naming-v1'\)/)
  assert.ok(migration.indexOf('ALTER TABLE public.skillor_account RENAME TO accounts') <
    migration.indexOf("INSERT INTO public.skillor_schema_revision (revision) VALUES ('sk010-naming-v1')"))
})

test('naming runner honors SQL-owned transaction boundaries',()=>{
  const runner=readFileSync(new URL('../../engineering/sk010/apply-naming.mjs',import.meta.url),'utf8')
  const migration=readFileSync(new URL('../../engineering/sk010/naming-development.sql',import.meta.url),'utf8')
  const preflight=readFileSync(new URL('../../engineering/sk010/preflight-naming.sql',import.meta.url),'utf8')
  assert.doesNotMatch(runner,/\['-X', '-v', 'ON_ERROR_STOP=1', '--single-transaction'/)
  assert.match(runner,/ON_ERROR_STOP=1/)
  assert.match(migration,/^BEGIN;/m)
  assert.match(migration,/^COMMIT;/m)
  assert.match(preflight,/^BEGIN READ ONLY;/m)
  assert.match(preflight,/^COMMIT;/m)
})

test('postflight checks cannot mutate the migrated database',()=>{
  const sql=readFileSync(new URL('../../engineering/sk010/verify-naming.sql',import.meta.url),'utf8')
  const runner=readFileSync(new URL('../../engineering/sk010/apply-naming.mjs',import.meta.url),'utf8')
  assert.match(sql,/^BEGIN READ ONLY;/m)
  assert.match(sql,/^SET LOCAL statement_timeout = '15s';/m)
  assert.match(sql,/^COMMIT;/m)
  assert.match(runner,/readFileSync\(new URL\('\.\/verify-naming\.sql'/)
  assert.match(runner,/if \(acceptance\.error \|\| acceptance\.status !== 0\)/)
})
