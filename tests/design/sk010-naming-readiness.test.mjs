// SK-010 naming readiness guard: fails until the raw SQL dependency cutover is complete.
// Run with: node --test tests/design/sk010-naming-readiness.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const file = (path) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const mappings = [
  ['skillor_account', 'accounts'],
  ['skillor_content', 'content'],
  ['skillor_asset', 'assets'],
  ['skillor_module', 'course_modules'],
  ['skillor_lesson', 'course_lessons'],
  ['skillor_registration', 'webinar_registrations'],
]
const consumers = [
  'server/services/sk010-postgres.ts',
  'server/services/development-account.ts',
  'engineering/sk010/publish.mjs',
  'engineering/sk010/verify-repository.mjs',
]
test('SK-010 naming migration requires the existing discovery view', () => {
  const sql = file('engineering/sk010/naming-development.sql')
  assert.match(sql, /to_regclass\('public\.skillor_discovery'\) IS NOT NULL/)
  assert.match(sql, /RAISE EXCEPTION 'SK-010 naming: discovery view missing'/)
  assert.match(sql, /BEGIN;/)
  assert.match(sql, /COMMIT;/)
})
test('Prisma and active raw SQL use renamed tables', () => {
  const schema = file('prisma/schema.prisma')
  for (const [oldName, newName] of mappings) {
    assert.ok(schema.includes('@@map("' + newName + '")'), newName + ' Prisma mapping missing')
    assert.ok(!schema.includes('@@map("' + oldName + '")'), oldName + ' Prisma mapping still active')
  }
  for (const path of consumers) {
    const source = file(path)
    for (const [oldName] of mappings) {
      assert.ok(!source.includes('public.' + oldName), path + ' still uses ' + oldName)
    }
  }
})
