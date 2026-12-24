// SK-010: exercise the actual deployment runner against disposable PostgreSQL.
// Postflight must succeed on the migrated fixture and reject injected writes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runNaming} from './apply-naming.mjs'
const env=process.env
assert.equal(env.PGHOST,'localhost')
assert.equal(env.PGDATABASE,'skillor_test')
for(const key of ['DATABASE_URL','DIRECT_URL']){
 const u=new URL(env[key]??'')
 assert.equal(u.hostname,'localhost')
 assert.equal(u.pathname,'/skillor_test')
}
const pg={PGHOST:'localhost',PGPORT:env.PGPORT??'5432',
 PGDATABASE:'skillor_test',PGUSER:env.PGUSER??'postgres',
 PGPASSWORD:env.PGPASSWORD??''}
const sql=readFileSync(new URL('./verify-naming.sql',import.meta.url),'utf8')
const success=runNaming(pg,sql)
assert.equal(success.error,undefined)
assert.equal(success.status,0,'Actual runner failed postflight against disposable database')
const marker='END\n$assert$;'
assert.ok(sql.includes(marker))
const malicious=sql.replace(marker,`UPDATE public.skillor_schema_revision
 SET revision=revision WHERE revision='sk010-naming-v1';
${marker}`)
const rejected=runNaming(pg,malicious)
assert.equal(rejected.error,undefined)
assert.notEqual(rejected.status,0,'Actual runner allowed a write inside postflight')
assert.match(rejected.stderr,/read-only transaction/i)
const reverified=runNaming(pg,sql)
assert.equal(reverified.status,0,'Injected write corrupted migrated fixture')
console.log('Deployment runner passed real postflight, refused injected write, and reverified')
