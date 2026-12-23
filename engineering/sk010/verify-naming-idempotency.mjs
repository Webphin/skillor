// The naming migration is intentionally one-shot. A replay must fail closed
// without changing the already migrated schema.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
if (process.env.PGHOST !== 'localhost' || process.env.PGDATABASE !== 'skillor_test' ||
    new URL(process.env.DATABASE_URL??'').hostname !== 'localhost' ||
    new URL(process.env.DIRECT_URL??'').hostname !== 'localhost') {
  throw new Error('Replay rejection test requires disposable local PostgreSQL')
}
const env={PATH:process.env.PATH,HOME:process.env.HOME,PGHOST:'localhost',
  PGPORT:process.env.PGPORT??'5432',PGDATABASE:'skillor_test',
  PGUSER:process.env.PGUSER??'postgres',PGPASSWORD:process.env.PGPASSWORD??''}
const sql=readFileSync(new URL('./naming-development.sql',import.meta.url),'utf8')
const replay=spawnSync('psql',['-X','-v','ON_ERROR_STOP=1','--file=-'],
  {env,input:sql,encoding:'utf8',timeout:120000})
assert.notEqual(replay.status,0,'Second naming migration must be rejected')
const verify=spawnSync('psql',['-X','-v','ON_ERROR_STOP=1','--file=-'],
  {env,input:readFileSync(new URL('./verify-naming.sql',import.meta.url),'utf8'),
   encoding:'utf8',timeout:120000})
assert.equal(verify.status,0,'Replay rejection changed the migrated schema')
console.log('SK-010 naming replay rejected without schema changes')
