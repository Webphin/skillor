// SK-010: simulate a missing source table inside a disposable transaction.
// The preflight must reject the mismatch, and PostgreSQL must roll back the fixture.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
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
    env:pg,input:sql,encoding:'utf8',timeout:30000
  })
}
const source=readFileSync(new URL('./preflight-naming.sql',import.meta.url),'utf8')
const block=source.match(/DO \$preflight\$[\s\S]*?\$preflight\$;/)?.[0]
assert.ok(block,'Read-only preflight DO block missing')
const rejected=psql(`BEGIN;
SET LOCAL statement_timeout='15s';
ALTER TABLE public.skillor_account RENAME TO skillor_account_temporarily_hidden;
${block}
ROLLBACK;
`)
assert.equal(rejected.error,undefined)
assert.notEqual(rejected.status,0,'Preflight accepted missing source table')
assert.match(rejected.stderr,/incompatible source\/target skillor_account/)
const verified=psql(`SELECT CASE WHEN
 to_regclass('public.skillor_account') IS NOT NULL
 AND to_regclass('public.skillor_account_temporarily_hidden') IS NULL
 AND to_regclass('public.accounts') IS NULL
 THEN 'PREFLIGHT_MISSING_TABLE_ROLLBACK_OK' ELSE 'INVALID' END;`)
assert.equal(verified.status,0)
assert.match(verified.stdout,/PREFLIGHT_MISSING_TABLE_ROLLBACK_OK/)
console.log('Preflight refused missing source table; disposable transaction rolled back')
