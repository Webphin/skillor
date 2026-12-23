// Prove that an interrupted naming cutover leaves the original relations intact.
// Disposable local PostgreSQL only. The deliberate SQL error is expected.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
const expected = ['skillor_account','skillor_content','skillor_asset',
  'skillor_module','skillor_lesson','skillor_registration']
const rejected = ['accounts','content','assets','course_modules','course_lessons','webinar_registrations']
if (process.env.PGHOST !== 'localhost' || process.env.PGDATABASE !== 'skillor_test' ||
    new URL(process.env.DATABASE_URL ?? '').hostname !== 'localhost' ||
    new URL(process.env.DIRECT_URL ?? '').hostname !== 'localhost') {
  throw new Error('Rollback test requires disposable local PostgreSQL')
}
const pg = {PATH:process.env.PATH,HOME:process.env.HOME,
  PGHOST:'localhost',PGPORT:process.env.PGPORT??'5432',
  PGUSER:process.env.PGUSER??'postgres',PGPASSWORD:process.env.PGPASSWORD??'',
  PGDATABASE:'skillor_test'}
function psql(sql) {
  return spawnSync('psql',['-X','-v','ON_ERROR_STOP=1','-A','-t','--file=-'],
    {env:pg,input:sql,encoding:'utf8',timeout:120000})
}
const migration=readFileSync(new URL('./naming-development.sql',import.meta.url),'utf8')
const body=migration.replace(/^BEGIN;\s*/,'').replace(/\s*COMMIT;\s*$/,'')
assert.notEqual(body,migration,'Unexpected naming migration boundaries')
const deliberate=psql('BEGIN;\n'+body+
  "\nDO $$ BEGIN RAISE EXCEPTION 'SK010 deliberate naming rollback'; END $$;\nCOMMIT;\n")
assert.notEqual(deliberate.status,0,'Injected failure must abort naming transaction')
const checks=[...expected.map(n=>`to_regclass('public.${n}') IS NOT NULL`),
  ...rejected.map(n=>`to_regclass('public.${n}') IS NULL`),
  "NOT EXISTS (SELECT 1 FROM public.skillor_schema_revision WHERE revision='sk010-naming-v1')",
  "position('public.skillor_content' IN pg_get_functiondef('public.skillor_assert_complete(uuid)'::regprocedure)) > 0",
  "position('TG_TABLE_NAME=''skillor_content''' IN pg_get_functiondef('public.skillor_check_content_change()'::regprocedure)) > 0"]
const result=psql('SELECT ('+checks.join(' AND ')+')::text;')
assert.equal(result.status,0,'Rollback inspection failed')
assert.equal(result.stdout.trim(),'true','Naming rollback left partial state')
console.log('SK-010 interrupted naming transaction rolled back all six renames')
