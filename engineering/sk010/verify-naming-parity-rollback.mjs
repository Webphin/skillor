// SK-010: prove atomic naming aborts when article identity parity changes
// between the separate preflight and the migration. Disposable PostgreSQL only.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const env=process.env
assert.equal(env.PGHOST,'localhost')
assert.equal(env.PGDATABASE,'skillor_test')
for(const key of ['DATABASE_URL','DIRECT_URL']){
 const u=new URL(env[key]??'')
 assert.equal(u.hostname,'localhost')
 assert.equal(u.pathname,'/skillor_test')
}
const pg={PATH:env.PATH,HOME:env.HOME,PGHOST:'localhost',
 PGPORT:env.PGPORT??'5432',PGDATABASE:'skillor_test',
 PGUSER:env.PGUSER??'postgres',PGPASSWORD:env.PGPASSWORD??''}
function psql(sql){
 return spawnSync('psql',['-X','-v','ON_ERROR_STOP=1','--file=-'],{
  env:pg,input:sql,encoding:'utf8',timeout:120000
 })
}
const source=readFileSync(new URL('./naming-development.sql',import.meta.url),'utf8')
const exact='(SELECT count(*) FROM skillor_d005_review.article) <>'
assert.ok(source.includes(exact),'Atomic identity parity guard missing')
const injected=source.replace(exact,'(SELECT count(*) + 1 FROM skillor_d005_review.article) <>')
const denied=psql(injected)
assert.equal(denied.error,undefined)
assert.notEqual(denied.status,0,'Naming migration accepted mismatched article identities')
assert.match(denied.stderr,/article identity parity changed since preflight/)
const intact=psql(`SELECT CASE WHEN
 to_regclass('public.skillor_content') IS NOT NULL
 AND to_regclass('public.content') IS NULL
 AND NOT EXISTS(SELECT 1 FROM public.skillor_schema_revision WHERE revision='sk010-naming-v1')
 THEN 'PARITY_ROLLBACK_INTACT' ELSE 'INVALID' END;`)
assert.equal(intact.status,0)
assert.match(intact.stdout,/PARITY_ROLLBACK_INTACT/)
console.log('Naming transaction rejected changed article identity parity without partial cutover')
