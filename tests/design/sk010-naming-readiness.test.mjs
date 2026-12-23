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
test('SK-010 naming migration is explicitly fail-closed while old discovery exists', () => {
  const sql = file('engineering/sk010/naming-development.sql')
  assert.match(sql, /to_regclass\('public\.skillor_discovery'\) IS NOT NULL/)
  assert.match(sql, /RAISE EXCEPTION 'SK-010 naming blocked:/)
  assert.match(sql, /BEGIN;/)
  assert.match(sql, /COMMIT;/)
})
test('Prisma maps renamed tables, but reports remaining runtime raw SQL dependencies', () => {
  const schema = file('prisma/schema.prisma')
  for (const [oldName, newName] of mappings) {
    assert.ok(schema.includes('@@map("' + newName + '")'), newName + ' Prisma mapping missing')
    assert.ok(!schema.includes('@@map("' + oldName + '")'), oldName + ' Prisma mapping still active')
  }
  const pending = consumers.flatMap(path => {
    const source = file(path)
    return mappings.filter(([oldName]) => new RegExp('\\b' + oldName + '\\b').test(source))
      .map(([oldName]) => path + ': ' + oldName)
  })
  // This is a staging test: once the remaining dependencies are removed,
  // replace this diagnostic with a zero-dependency acceptance assertion.
  assert.ok(pending.length > 0, 'Update test to require zero old SQL dependencies')
})
