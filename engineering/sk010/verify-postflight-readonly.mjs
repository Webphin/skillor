// SK-010: prove postflight's transaction refuses an injected write.
// Disposable PostgreSQL only. The production runner never executes this test.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
const env=process.env
assert.equal(env.PGHOST,'localhost')
assert.equal(env.PGDATABASE,'skillor_test')
for(const key of ['DATABASE_URL','DIRECT_URL']){
 const url=new URL(env[key]??'')
 assert.equal(url.hostname,'localhost')
 assert.equal(url.pathname,'/skillor_test')
}
const pg={PATH:env.PATH,HOME:env.HOME,PGHOST:'localhost',
 PGPORT:env.PGPORT??'5432',PGDATABASE:'skillor_test',
 PGUSER:env.PGUSER??'postgres',PGPASSWORD:env.PGPASSWORD??''}
function psql(sql){
 return spawnSync('psql',['-X','-v','ON_ERROR_STOP=1','--file=-'],{
  env:pg,input:sql,encoding:'utf8',timeout:30000
 })
}
const sql=readFileSync(new URL('./verify-naming.sql',import.meta.url),'utf8')
assert.match(sql,/^BEGIN READ ONLY;/m)
const marker='END\n$assert$;'
assert.ok(sql.includes(marker),'Postflight assertion block not found')
const malicious=sql.replace(marker,`UPDATE public.skillor_schema_revision
 SET revision=revision WHERE revision='sk010-naming-v1';
${marker}`)
const denied=psql(malicious)
assert.equal(denied.error,undefined)
assert.notEqual(denied.status,0,'Postflight unexpectedly permitted a database write')
assert.match(denied.stderr,/read-only transaction/i)
const intact=psql(`SELECT CASE WHEN
 (SELECT count(*) FROM public.skillor_schema_revision WHERE revision='sk010-naming-v1')=1
 AND to_regclass('public.content') IS NOT NULL
 AND to_regclass('public.skillor_content') IS NULL
 THEN 'POSTFLIGHT_READ_ONLY_INTACT' ELSE 'INVALID' END;`)
assert.equal(intact.status,0)
assert.match(intact.stdout,/POSTFLIGHT_READ_ONLY_INTACT/)
console.log('Read-only postflight rejected an injected write; naming state intact')
